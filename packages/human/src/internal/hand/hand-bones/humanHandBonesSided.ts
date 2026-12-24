import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHandBones } from "../IHumanHandBones";

/** The hand of a side: the left one, or its reflection. */
export function humanHandBonesSided(
  hand: IHumanHandBones.IOutput,
  sign: 1 | -1,
): IHumanHandBones.IOutput {
  if (sign === 1) return hand;
  function point(value: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    return [value[0], value[1], -value[2]];
  }
  function digit(
    value: IHumanHandBones.IDigit,
  ): IHumanHandBones.IDigit {
    return { centres: value.centres.map(point) };
  }
  const fingers: Record<
    IHumanHandBones.Finger,
    IHumanHandBones.IDigit
  > = {
    Index: digit(hand.fingers.Index),
    Middle: digit(hand.fingers.Middle),
    Ring: digit(hand.fingers.Ring),
    Little: digit(hand.fingers.Little),
  };
  return {
    frame: {
      along: point(hand.frame.along),
      across: point(hand.frame.across),
      palmar: point(hand.frame.palmar),
    },
    fingers,
    thumb: digit(hand.thumb),
    knuckle: fingers.Middle.centres[0]!,
  };
}
