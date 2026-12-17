import type { IAutoMovieHumanDigitJointRelief } from "@automovie/interface";

import { HUMAN_DIGIT_JOINT_RELIEF_SHARE } from "./HUMAN_DIGIT_JOINT_RELIEF_SHARE";

/** Radial swelling at the joint centre in mm, shared by height and slope. */
export function humanDigitJointReliefAmplitude(
  input: IAutoMovieHumanDigitJointRelief.IInput,
): number {
  const share: number = input.share ?? HUMAN_DIGIT_JOINT_RELIEF_SHARE;
  const height: number = share * input.radius;
  if (
    !Number.isFinite(input.at) || !Number.isFinite(input.half) ||
    input.half <= 0 || input.radius < 0 || share < 0 || !Number.isFinite(height)
  )
    throw new Error("Invalid joint relief centre, half extent or amplitude");
  return height;
}
