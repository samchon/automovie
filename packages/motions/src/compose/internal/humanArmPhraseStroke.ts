import type {
  IAutoMovieMotionHumanArmPhrase,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";
import { humanArmPhraseStrokePrimitive } from "./humanArmPhraseStrokePrimitive";

/*
 * A stroke: the hand is brought to a ready pose by `ready`, waits until
 * `strokeStart`, follows a path until `strokeEnd`, stays at the path's end
 * until `relax` and is back at `end` (a gesture, a guard, a drawn line).
 * Parameter props: The phrase and the path: current target at progress 0 through
 * 1, optionally borrowing same-body FK and genuine ROM metadata as its
 * fourth/fifth arguments only during that invocation.
 * Returns: The primitive, with a contact window from `strokeStart` to `relax`
 * when the phrase states a contact.
 */
export function humanArmPhraseStroke(
  props: IAutoMovieMotionHumanArmPhrase.IStrokeProps,
): IAutoMovieMotionHumanPrimitive {
  return humanArmPhraseStrokePrimitive(props, undefined, false);
}
