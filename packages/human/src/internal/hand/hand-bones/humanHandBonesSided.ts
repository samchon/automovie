import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHandBones,
} from "@automovie/interface";

/**
 * Reflect the generating points and directions together, retaining the
 * digit's material dorsal rather than reconstructing it from bent bones.
 */
export function humanHandBonesSided(
  hand: IAutoMovieHumanHandBones.IOutput,
  sign: 1 | -1,
): IAutoMovieHumanHandBones.IOutput {
  if (sign === 1) return hand;
  function point(value: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    return [value[0], value[1], -value[2]];
  }
  function digit(
    value: IAutoMovieHumanHandBones.IDigit,
  ): IAutoMovieHumanHandBones.IDigit {
    return {
      centres: value.centres.map(point),
      dorsal: point(value.dorsal),
    };
  }
  const fingers: Record<
    IAutoMovieHumanHandBones.Finger,
    IAutoMovieHumanHandBones.IDigit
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
    radialCenter: hand.radialCenter,
    fingers,
    thumb: digit(hand.thumb),
    knuckle: fingers.Middle.centres[0]!,
    crease: point(hand.crease),
  };
}
