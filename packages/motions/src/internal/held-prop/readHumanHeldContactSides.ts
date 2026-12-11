import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHeldPropEffector } from "./prepareHeldPropEffector";
import { readHeldPropRimTurns } from "./readHeldPropRimTurns";

/**
 * The effectors of an upright vessel at every side of its rim the search
 * tries (`SIDES`, the act's own side first), for an act that searches the
 * side with its own admission, as a drink does (`handToFaceVessel`).
 * Parameter context: The action's context; the prop is read in the hand at the
 * action's entry.
 * Parameter row: The act's use of the prop.
 * Parameter side: The holding hand.
 * Parameter subject: The prop's subject id.
 * Parameter point: The prop's point; the row's own when absent.
 * Returns: One effector per side, in `SIDES`' order for the right hand and in
 * its mirror's for the left.
 * As `effector`.
 */
export function readHumanHeldContactSides(
  context: Parameters<typeof prepareHeldPropEffector>[0],
  row: IAutoMovieMotionHumanHeld.IUse,
  side: AutoMovieHumanSide,
  subject: string,
  point: string | undefined,
): IAutoMovieResult<IAutoMovieMotionHumanTouchEffector.IEffector[], IAutoMovieMotionError, null> {
  const effect: ReturnType<typeof prepareHeldPropEffector> = prepareHeldPropEffector(
    context,
    row,
    side,
    subject,
    point,
  );
  return effect.success
    ? { ...effect, value: readHeldPropRimTurns(side).map((turn) => effect.value(turn)) }
    : effect;
}
