import {
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryJointRomOperations,
  AutoMovieGeometrySwingTwistRange,
} from "@automovie/geometry";
import type { IAutoMovieBone, IAutoMovieJointAxes, IAutoMovieJointConstraint } from "@automovie/interface";

/**
 * Prepare the check of one bone against its range, read by the axes that turn the bone.
 *
 * A range of swing and twist read by other axes would refuse a pose that the clamp of
 * the same bone lets stand.
 *
 * @param given Axes for a bone that states none itself. Absent, those of the humanoid.
 */
export function prepareBoneRangeScan(
  { bone, axes }: Pick<IAutoMovieBone, "bone" | "axes">,
  constraint: IAutoMovieJointConstraint,
  given?: IAutoMovieJointAxes,
): ReturnType<typeof AutoMovieGeometryJointRomOperations.prepareScanJointRom> {
  const frame = constraint.swingTwist
    ? AutoMovieGeometrySwingTwistRange.fromAxes(bone, axes ?? given ?? AutoMovieGeometryHumanoidJointAxes[bone])
    : undefined;
  return AutoMovieGeometryJointRomOperations.prepareScanJointRom(
    bone, constraint, frame && AutoMovieGeometrySwingTwistRange.prepare(bone, frame, constraint),
  );
}
