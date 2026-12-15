import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { type AutoMovieArchetypeEquine } from "../../animals/equine/AutoMovieArchetypeEquine";

/**
 * A point of the breast collar round the front of the chest, in the horse's
 * space: at the point of draft's height, on the trunk's front end's level
 * section through the two points of draft about the shoulder joints' plane,
 * `angle` radians of that ellipse from the `+X` side toward the front. The
 * front end is a half-ellipsoid, so its level section keeps the barrel's
 * depth-to-width ratio forward of the half-width at that height.
 * @param rig The horse's rest rig.
 * @param angle Parametric radians from the `+X` side, `pi / 2` the
 * chest's front, `pi` the `-X` side.
 * @returns The point.
 */
export function chestEquineHarness(
  rig: AutoMovieArchetypeEquine.IRig,
  angle: number,
): IAutoMovieVector3 {
  const forward: number =
    (rig.draft.x * rig.barrel.halfDepth) / rig.barrel.halfWidth;
  return AutoMovieCoreVector3.create(
    rig.draft.x * Math.cos(angle),
    rig.draft.y,
    rig.trunk / 2 + forward * Math.sin(angle),
  );
}
