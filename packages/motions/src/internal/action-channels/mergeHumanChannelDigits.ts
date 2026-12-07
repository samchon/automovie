import type {
  IAutoMovieHumanDigitGoal,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IHumanChannelHand } from "./IHumanChannelHand";

/**
 * The digit goals of a merge, each present one taken from the written posture
 * when its digit is claimed and from the base otherwise; none where no digit
 * has a goal.
 */
export function mergeHumanChannelDigits(
  left: IHumanChannelHand,
  right: IHumanChannelHand,
  base: IAutoMovieMotionHumanPosture["digits"],
  written: IAutoMovieMotionHumanPosture["digits"],
): IAutoMovieMotionHumanPosture["digits"] {
  if (base === undefined && written === undefined) return undefined;
  const leftThumb: IAutoMovieHumanDigitGoal | undefined = (left.thumb
    ? written
    : base)?.leftThumb;
  const leftIndex: IAutoMovieHumanDigitGoal | undefined = (left.index
    ? written
    : base)?.leftIndex;
  const leftMiddle: IAutoMovieHumanDigitGoal | undefined = (left.middle
    ? written
    : base)?.leftMiddle;
  const leftRing: IAutoMovieHumanDigitGoal | undefined = (left.ring
    ? written
    : base)?.leftRing;
  const leftLittle: IAutoMovieHumanDigitGoal | undefined = (left.little
    ? written
    : base)?.leftLittle;
  const rightThumb: IAutoMovieHumanDigitGoal | undefined = (right.thumb
    ? written
    : base)?.rightThumb;
  const rightIndex: IAutoMovieHumanDigitGoal | undefined = (right.index
    ? written
    : base)?.rightIndex;
  const rightMiddle: IAutoMovieHumanDigitGoal | undefined = (right.middle
    ? written
    : base)?.rightMiddle;
  const rightRing: IAutoMovieHumanDigitGoal | undefined = (right.ring
    ? written
    : base)?.rightRing;
  const rightLittle: IAutoMovieHumanDigitGoal | undefined = (right.little
    ? written
    : base)?.rightLittle;
  if (
    leftThumb === undefined &&
    leftIndex === undefined &&
    leftMiddle === undefined &&
    leftRing === undefined &&
    leftLittle === undefined &&
    rightThumb === undefined &&
    rightIndex === undefined &&
    rightMiddle === undefined &&
    rightRing === undefined &&
    rightLittle === undefined
  )
    return undefined;
  return {
    ...(leftThumb === undefined ? {} : { leftThumb }),
    ...(leftIndex === undefined ? {} : { leftIndex }),
    ...(leftMiddle === undefined ? {} : { leftMiddle }),
    ...(leftRing === undefined ? {} : { leftRing }),
    ...(leftLittle === undefined ? {} : { leftLittle }),
    ...(rightThumb === undefined ? {} : { rightThumb }),
    ...(rightIndex === undefined ? {} : { rightIndex }),
    ...(rightMiddle === undefined ? {} : { rightMiddle }),
    ...(rightRing === undefined ? {} : { rightRing }),
    ...(rightLittle === undefined ? {} : { rightLittle }),
  };
}
