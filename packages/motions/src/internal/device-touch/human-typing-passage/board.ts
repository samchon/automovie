import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanTypeText,
} from "@automovie/interface";

import type { BoardContext } from "./BoardContext";
import { placeBoard as humanTypingPassagePlaceBoard } from "./placeBoard";

/**
 * The keyboard a prop declares, where it stands at the action's start: its
 * `homeRow` contact's place, and the heading that faces it from its `+Z`
 * side, where `AutoMovieArchetypeKeyboard.create` puts the typist.
 * Parameter context: The action's context.
 * Parameter subject: The keyboard's prop subject.
 * Returns: The home row's middle and the typist's heading.
 * When the prop declares no `homeRow` or `keys`, or
 * its key field is narrower than the letter rows.
 */
export function board(
  context: Pick<IAutoMovieMotionHumanActionContext, BoardContext>,
  subject: string,
): IAutoMovieMotionHumanTypeText.IBoard {
  return humanTypingPassagePlaceBoard(
    context.prop(subject),
    subject,
    context.offset,
  );
}
