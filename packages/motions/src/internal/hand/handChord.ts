import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanDigit,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { pressing } from "./pressing";
import { surfaceOf } from "./surfaceOf";

/**
 * Presses several fingertips of one hand down at once, each on its own key or
 * string, and lets them back up together: a chord on a keyboard, two strings
 * stopped on a fretboard.
 */
export function handChord<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanHand.IChord<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  if (props.keys.length === 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "keys",
      value: 0,
      reason: "a chord presses at least one key",
      fix: "name at least one key",
    });
  const digits = props.keys.map((key: IAutoMovieMotionHumanHand.IChordKey) => ({
    digit: `${props.side}${surfaceOf(key.digit).digit}` as AutoMovieHumanDigit,
    surface: key.digit,
  }));
  const used = new Map<AutoMovieHumanDigit, number>();
  for (const [index, { digit, surface }] of digits.entries()) {
    if (used.has(digit))
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `keys[${index}].digit`,
          value: surface,
          reason: `an earlier key of the chord uses ${digit} too`,
          fix: "give each key its own digit",
        });
    if (!AutoMovieEngineKinematics.humanoidDigitBones(digit).every(
      (bone: AutoMovieHumanoidBone): boolean => context.body.topology.reachableBones.includes(bone),
    ))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter", axis: `keys[${index}].digit`, value: surface,
        reason: `the rig does not have a complete ${digit}`,
        fix: "use a digit the rig has",
      });
    used.set(digit, index);
  }
  return pressing(
    context,
    props,
    props.keys,
    "keys",
    undefined,
    "AutoMovieMotionHumanHand.chord",
    {
      digits,
      axis: (digit: AutoMovieHumanDigit): string => `keys[${used.get(digit)!}].target`,
    },
  );
}
