import { AutoMovieGeometryRigRoomOperations as Room } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
  IAutoMovieRigRelation,
} from "@automovie/interface";

import { coordinateUnknowns } from "../staging-reading/coordinateUnknowns";
import { findWays } from "../staging-reading/findWays";
import type { IRigTie } from "./IRigTie";
import { relationLinks } from "./relationLinks";

/**
 * List what the rig of a body ties without a statement: its couplings, a range that
 * another coordinate narrows, the three coordinates of a ball, and parts that keep to each
 * other in every pose.
 *
 * @param roots The numbering of the unknowns, by `numberUnknowns`.
 */
export function rigTies(
  staging: IAutoMovieResolvedStaging,
  roots: Int32Array,
  body: number,
): readonly IRigTie[] {
  const { rig }: { readonly rig: IAutoMovieResolvedRig } = staging.bodies[body]!;
  const ties: IRigTie[] = [];
  for (const coupling of rig.couplings) {
    if (coupling.type === "sum") add(Room.coordinatesOf(coupling), true);
    // The one that frees may stay where it is, so nothing has to move with the locked one.
    else if (coupling.type === "latch")
      add([coupling.locked, coupling.by], false);
    else if (coupling.type === "loop")
      ties.push({ unknowns: wayBetween([coupling.a.link, coupling.b.link]), moves: true });
    else add([...Room.leadersOf(coupling, coupling.follower), coupling.follower], true);
  }
  rig.coordinates.forEach(({ by }, coordinate: number): void => {
    if (by !== null) add([coordinate, by.coordinate], false);
  });
  for (const { first, count } of rig.links)
    if (count === 3 && rig.coordinates[first]!.motion === "swing-x")
      add([first, first + 1, first + 2], false);
  rig.rig.relations?.forEach((relation: IAutoMovieRigRelation): void => {
    ties.push({
      unknowns: wayBetween(relationLinks(rig, relation)),
      moves: false,
    });
  });
  return ties.filter(({ unknowns }): boolean => unknowns.length > 1);

  function add(coordinates: ArrayLike<number>, moves: boolean): void {
    ties.push({
      unknowns: coordinateUnknowns(staging, roots, {
        body,
        coordinates: Int32Array.from(coordinates),
        shares: null,
      }),
      moves,
    });
  }

  function wayBetween(links: readonly number[]): readonly number[] {
    const ends = links.map((link: number) => ({ body, link, target: false }));
    return Array.from(
      findWays(staging, roots, [], { compared: [{ ends, unknowns: [], world: false }], moved: null, lets: "none" }).reads,
    );
  }
}
