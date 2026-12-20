import type {
  IAutoMovieJointConstraint,
  IAutoMovieJointRotationFrame,
} from "@automovie/interface";

import { raise } from "./raise";
import { reach } from "./reach";
import { widen } from "./widen";

/** Build the region's radius on each ray: reached, widened and raised. */
export function build(
  constraint: IAutoMovieJointConstraint,
  joint: IAutoMovieJointRotationFrame,
): Float64Array {
  // The limb points no farther from rest than its stated reach, which keeps
  // the rest direction's antipode outside (`ISwingTwist.reach`).
  const cap: number = constraint.swingTwist?.reach ?? 180;
  return raise(widen(reach(constraint, joint), constraint, joint)).map(
    (radius: number): number => Math.min(cap, radius),
  );
}
