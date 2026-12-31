import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieDirection,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieRigidTransform,
  IAutoMovieTolerance,
} from "@automovie/interface";

import { refuseWay } from "../path-laying/refuseWay";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { AskedDirection } from "../statement-measuring/AskedDirection";
import type { IPoseProblem } from "./IPoseProblem";
import type { preparePoseRig } from "./preparePoseRig";
import { RIG_SHARE } from "./RIG_SHARE";

/**
 * Find the frames that the rigs keep in place against each other, as far as unknowns move
 * them: both ends of each closed loop and the surfaces that lie on each other.
 *
 * Parts that stay apart or inside each other are pairs of solids, which the caller hands on.
 *
 * @param begin Number of the first of them in the ground. The others follow downwards.
 */
export function findJoints(
  bodies: readonly IPoseProblem.IBody[],
  tolerance: IAutoMovieTolerance,
  begin: number,
  findings: StagedFinding[],
  layouts: readonly ReturnType<typeof preparePoseRig>[],
): readonly IPoseProblem.IKeptFrames[] {
  const found: IPoseProblem.IKeptFrames[] = [];
  const held = (value: number): AskedDirection => ({
    type: "range",
    least: value,
    most: value,
    leastRate: 0,
    mostRate: 0,
  });
  for (const [place, { body, rig, columns }] of bodies.entries()) {
    const { loops, covers } = layouts[place]!;
    const moves = (links: readonly number[]): boolean =>
      links.some((link: number): boolean => {
        const { first, count } = rig.links[link]!;
        return columns.subarray(Math.max(first, 0), Math.max(first, 0) + count).some(
          (column: number): boolean => column >= 0,
        );
      });
    const fixed = (
      link: number,
      transform: IAutoMovieRigidTransform,
    ): IAutoMovieResolvedFrameFixed => ({
      type: "fixed",
      body,
      link,
      site: -1,
      transform,
    });

    for (const { coupling, index, links } of loops) {
      if (!moves(links)) continue;
      found.push({
        number: begin - found.length,
        body: place,
        part: rig.rig.couplings![index]!.id,
        outline: null,
        ask: {
          type: "hold",
          a: fixed(coupling.a.link, coupling.a.transform),
          b: fixed(coupling.b.link, coupling.b.transform),
          surfaces: null,
          directions: AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES.map((name): AskedDirection =>
            askDirection(coupling.hold[name]),
          ),
          tolerance: {
            distance: RIG_SHARE * tolerance.distance,
            angle: RIG_SHARE * tolerance.angle,
          },
        },
      });
    }

    for (const { relation, index, cover, links, points } of covers) {
      if (typeof cover === "string") {
        findings.push(...refuseWay("AutoMovieKinematicsPoseSolve.solve", {
          kind: "missing", value: relation.id, expected: cover,
          reason: `The rig ${rig.rig.id} states that ${relation.of} lies on ${relation.on}, and that cannot be measured on a pose, so no pose keeps it.`,
          fix: "Name two sites on links whose surfaces are a patch or line on a patch, line or supported solid.",
        }, ["bodies", body, "rig", "relations", index]).errors);
        continue;
      }
      if (!moves(links)) continue;
      const distance: number = relation.tolerance ?? AutoMovieGeometryRigReadingOperations.PLACEMENT_ACCURACY;
      // The plane and edge rows give exact local directions at a flat contact.
      // The additional row asks about the whole surface, even between those points.
      for (const { lower, upper, at, corner, outline, radius } of points())
        found.push({
          number: begin - found.length,
          body: place,
          part: relation.id,
          outline,
          ask: {
            type: "hold",
            surfaces: null,
            a: fixed(lower, at),
            b: fixed(upper, corner),
            directions: [null, held(radius), null, null, null, null],
            tolerance: { distance, angle: distance },
          },
        });
      const identity: IAutoMovieRigidTransform = {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      };
      found.push({
        number: begin - found.length,
        body: place,
        part: relation.id,
        outline: null,
        cover,
        ask: {
          type: "hold",
          surfaces: null,
          a: fixed(cover.b, identity),
          b: fixed(cover.a, identity),
          directions: [null, null, null, null, null, null],
          tolerance: { distance, angle: tolerance.angle },
        },
      });
    }
  }
  return found;
}

/** What one direction of a loop asks. A rig has no clock, so every value is a number. */
function askDirection(
  direction: IAutoMovieDirection | undefined,
): AskedDirection {
  if (direction === undefined)
    return { type: "range", least: 0, most: 0, leastRate: 0, mostRate: 0 };
  const read = (value: unknown, open: number): number => (typeof value === "number"
    ? value
    : open);
  if (direction.type === "held")
    return { type: "range", least: read(direction.value, 0), most: read(direction.value, 0), leastRate: 0, mostRate: 0 };
  if (direction.type !== "bounded") return null;
  return {
    type: "range",
    least: read(direction.least, -Infinity),
    most: read(direction.most, Infinity),
    leastRate: 0,
    mostRate: 0,
  };
}
