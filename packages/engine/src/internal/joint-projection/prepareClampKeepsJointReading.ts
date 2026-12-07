import type {
  IAutoMovieJointPose,
  IAutoMovieRestFrame,
} from "@automovie/interface";

/**
 * A reader of whether the clamp left the asked reading as it is on every axis,
 * to the coordinate sweep's own 1e-9 degrees. A null coordinate reads as its
 * axis's clinical zero.
 */
export function prepareClampKeepsJointReading(
  frame: IAutoMovieRestFrame | undefined,
): (shown: IAutoMovieJointPose, raw: IAutoMovieJointPose) => boolean {
  const fFrame = frame?.flexion;
  const aFrame = frame?.abduction;
  const tFrame = frame?.twist;
  const zF: number =
    fFrame !== undefined ? fFrame.sign * 0 + fFrame.neutral : 0;
  const zA: number =
    aFrame !== undefined ? aFrame.sign * 0 + aFrame.neutral : 0;
  const zT: number =
    tFrame !== undefined ? tFrame.sign * 0 + tFrame.neutral : 0;
  return (shown: IAutoMovieJointPose, raw: IAutoMovieJointPose): boolean =>
    Math.abs((shown.flexion ?? zF) - (raw.flexion ?? zF)) <= 1e-9 &&
    Math.abs((shown.abduction ?? zA) - (raw.abduction ?? zA)) <= 1e-9 &&
    Math.abs((shown.twist ?? zT) - (raw.twist ?? zT)) <= 1e-9;
}
