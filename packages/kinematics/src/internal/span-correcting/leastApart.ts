import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { freedomOf } from "../joint-keeping/freedomOf";
import { coordinateTolerance } from "../least-work/coordinateTolerance";
import { MET } from "../pose-solve/MET";

/**
 * The least time between two solved seconds that the accuracy of a solve can tell apart.
 *
 * A solve closes in on a pose up to a share of the tolerance. The cubic to a pose that is off by `e` after
 * `h` seconds has an acceleration of up to `6 e / h²` from that alone. Nearer than `sqrt(6 e / a)` the poses
 * of a joint that may gain `a` pass its limit by what the solve leaves open, however exact the way is. A root
 * has no limit of its own. What leaves the ground falls with gravity, so that is its measure, and an unfixed
 * body whose moved coordinates carry mass under gravity shares that same support acceleration bound.
 *
 * @returns Seconds, and 0 where nothing that may move has a measure of its acceleration.
 */
export function leastApart(
  { staging: { gravity, tolerance }, bodies }: Pick<IAutoMovieResolvedStaging, "staging" | "bodies">,
  unknowns: readonly IAutoMovieResolvedPart.IUnknown[],
): number {
  let square: number = 0;
  const hold = (error: number, acceleration: number): void => {
    if (acceleration > 0) square = Math.max(square, (6 * MET * error) / acceleration);
  };
  const pull: number = AutoMovieGeometryVector3.length(gravity);
  for (const { body, root, coordinates } of unknowns) {
    const { rig, fixed } = bodies[body]!;
    if (root || (!fixed && pull > 0 && carriesMass(rig, coordinates)))
      hold(tolerance.distance, pull);
    for (const coordinate of coordinates)
      hold(
        coordinateTolerance(rig, coordinate, tolerance),
        freedomOf(rig, coordinate)?.acceleration ?? 0,
      );
  }
  return Math.sqrt(square);
}

/** Whether any moved coordinate drives a link subtree with positive mass. */
function carriesMass(
  { links, coordinates, rig }: Pick<IAutoMovieResolvedRig, "links" | "coordinates" | "rig">,
  moved: Int32Array,
): boolean {
  if (moved.length === 0) return false;
  const heavy: Uint8Array = new Uint8Array(links.length);
  let anyHeavy: boolean = false;
  for (let link: number = 0; link < links.length; ++link) {
    const mass = rig.links[link]?.mass;
    if (mass !== null && mass !== undefined && mass.mass > 0) {
      heavy[link] = 1;
      anyHeavy = true;
    }
  }
  if (!anyHeavy) return false;
  // A link comes behind the one that carries it.
  for (let link: number = links.length - 1; link > 0; --link) {
    if (heavy[link] === 1) {
      const parent: number = links[link]!.parent;
      if (parent >= 0) heavy[parent] = 1;
    }
  }
  for (let i: number = 0; i < moved.length; ++i) {
    const link: number = coordinates[moved[i]!]?.link ?? -1;
    if (link >= 0 && heavy[link] === 1) return true;
  }
  return false;
}
