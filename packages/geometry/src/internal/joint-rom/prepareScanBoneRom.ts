import type {
  IAutoMovieBone,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
} from "@automovie/interface";

import { prepareSwingTwistRange } from "../kinematics/swing-twist/prepareSwingTwistRange";
import { swingTwistRangeFromAxes } from "../kinematics/swing-twist/swingTwistRangeFromAxes";
import type { IRomScan } from "./IRomScan";
import { prepareScanJointRom } from "./prepareScanJointRom";

/**
 * Prepare the check of one bone against its range, read by the axes that turn the bone.
 *
 * A range of swing and twist read by other axes would refuse a pose that the clamp of
 * the same bone lets stand. So the bone's own axes come first, then the given ones, and a
 * bone without either is refused instead of read by axes that its name suggests.
 *
 * @param given Axes for a bone that states none itself.
 */
export function prepareScanBoneRom(
  { bone, axes }: Pick<IAutoMovieBone, "bone" | "axes">,
  constraint: IAutoMovieJointConstraint,
  given?: IAutoMovieJointAxes,
): IRomScan {
  if (!constraint.swingTwist) return prepareScanJointRom(bone, constraint);
  const frame = swingTwistRangeFromAxes(bone, axes ?? given);
  if (frame === undefined)
    throw new Error(`Bone ${bone} states a range of swing and twist, and no axes to read it by.`);
  return prepareScanJointRom(
    bone,
    constraint,
    prepareSwingTwistRange(bone, frame, constraint),
  );
}
