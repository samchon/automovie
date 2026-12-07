import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHandBones,
} from "@automovie/interface";

/**
 * Reflect the generating points and directions together, retaining the
 * digit's material dorsal rather than reconstructing it from bent bones.
 *
 * @evidence contracts/common.md#principled-implementation Applies the body's declared bilateral reflection to every source point and material direction together.
 * @evidence contracts/common.md#clear-and-simple-design One sided record supplies both skeleton and original digit construction.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts No frame is re-estimated from bent joints and no new posture or person coefficient is introduced.
 * @evidence contracts/common.md#meaningful-documentation Distinguishes generating material directions from a reconstructed phalanx normal.
 * @evidence contracts/performance.md#efficient-algorithms Reflects five fixed-size digit records with constant-size vector arithmetic.
 * @evidence contracts/performance.md#reuse-equivalent-work The canonical side reuses its actual source; the reflected record is shared by bind and curve consumers.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Returns source-owned records without a global cache or calibration reference.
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
