import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IContactSides } from "./IContactSides";
import type { IPlanePoint } from "./IPlanePoint";
import type { IStandingContact } from "./IStandingContact";
import type { ITakenPlace } from "./ITakenPlace";
import type { RelationStatement } from "./RelationStatement";
import { placeOnGround } from "./placeOnGround";
import { readOutline } from "./readOutline";
import { turnAbout } from "./turnAbout";
import { turnOutline } from "./turnOutline";

const UP = { x: 0, y: 1, z: 0 };

/**
 * List where others stand on the ground of an end, in the plane of that ground.
 *
 * Whatever has a surface and stands in the same plane of the same link takes its place, be it the
 * end of a chain or not. What the same chain carries as this end takes none: links on the same
 * chain or its subtree move together and lie side by side by the rig.
 *
 * @param standing What stands there while this end does.
 * @param tolerance Metres and degrees that count as none.
 */
export function listTaken(
  staging: IAutoMovieResolvedStaging, { tip, ground, chain }: IContactSides, standing: readonly IStandingContact[],
  tolerance: { readonly distance: number; readonly angle: number },
  outlineOf: readOutline.Reader = readOutline,
): readonly ITakenPlace[] {
  if (ground.type !== "fixed" || standing.length === 0) return [];
  const relate = AutoMovieGeometryRigidTransform.prepareRelative(
    ground.transform,
  );
  const level: number = AutoMovieGeometryMath.cos(
    AutoMovieGeometryMath.radians(tolerance.angle),
  );
  const chainLinks = new Set<number>(chain.links);
  chainLinks.add(tip.link);
  const onOwnChainCache = new Map<number, boolean>();
  return standing.flatMap((one): readonly ITakenPlace[] => {
    const { frames, statement, address } = staging.statements[one.statement]!;
    const faces: boolean = (statement as RelationStatement).meet === "surfaces";
    return [true, false].flatMap((first): readonly ITakenPlace[] => {
      const [other, under] = first ? [frames[0]!, frames[1]!] : [frames[1]!, frames[0]!];
      if (
        other.type !== "fixed" || under.type !== "fixed" || under.body !== ground.body || under.link !== ground.link
      )
        return [];
      if (
        (other.body === ground.body && other.link === ground.link) || (other.body === tip.body && isOnOwnChain(other.link))
      )
        return [];
      const seat: IAutoMovieRigidTransform = relate(under.transform);
      const { x, y, z, w } = seat.rotation;
      if (
        Math.abs(seat.position.y) > tolerance.distance || w * w + y * y - x * x - z * z < level
      )
        return [];
      const turn: number = one.turn ?? 0;
      const yaw: number = AutoMovieGeometryMath.radians(first && !faces ? -turn : turn);
      const at: IPlanePoint = placeOnGround(first, faces, yaw, one);
      const turned: number = turnAbout(seat.rotation, UP) ?? 0;
      return (outlineOf(staging, other, tolerance.distance) ?? []).map((
        part,
      ) => ({
        outline: turnOutline(turnOutline(part, faces, yaw).map((corner) => ({ x: at.x + corner.x, z: at.z + corner.z })), false, turned)
          .map((corner): IPlanePoint => ({ x: seat.position.x + corner.x, z: seat.position.z + corner.z })),
        by: { type: "statement", statement: address },
      }));
    });
  });

  /** Whether a link lies on the chain of this end or hangs from its last link. */
  function isOnOwnChain(link: number): boolean {
    if (chainLinks.has(link)) return true;
    const cached = onOwnChainCache.get(link);
    if (cached !== undefined) return cached;
    const { links } = staging.bodies[tip.body]!.rig;
    let found = false;
    for (let at: number = link; at >= 0; at = links[at]!.parent) {
      if (at === tip.link) {
        found = true;
        break;
      }
    }
    onOwnChainCache.set(link, found);
    return found;
  }
}
