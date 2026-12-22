import { AutoMovieGeometryBodySolveOperations as Solve, AutoMovieGeometryVector3 as V } from "@automovie/geometry";

import type { IBodyDemand } from "./IBodyDemand";

/** Metres, or units of a variable, that rounding alone can put between equal poses. */
const ROUNDING: number = 1e-6;

/**
 * Prepare the reading of a jump of the reference between the two limits of one
 * time: the change that takes the later pose back to the earlier one, or null
 * where one change serves both.
 */
export function prepareBodyJump(body: Solve.IArticulatedBody) {
  const pose: Solve.IArticulatedPose = body.open();
  return function read(before: IBodyDemand, after: IBodyDemand): Float64Array | null {
    const jump: Float64Array = new Float64Array(body.count);
    pose.refer(after.root, after.joints);
    pose.toward(before.root, before.joints, jump);
    const moved: boolean = jump.some((value) => Math.abs(value) > ROUNDING);
    const parted: boolean = after.holds.some(({ bone, local, target, exact }) => exact && target && before.holds.some((hold) =>
      hold.exact && hold.target && hold.bone === bone && V.distance(hold.local, local) <= ROUNDING &&
      V.distance(hold.target, target) > ROUNDING));
    return moved || parted ? jump : null;
  };
}
