import type { IAutoMovieDialogueActivityRange } from "@automovie/interface";

import { DIALOGUE_JAW_OPENING_MM } from "./DIALOGUE_JAW_OPENING_MM";
import { dialogueActivity } from "./dialogueActivity";

/**
 * Jaw opening of a human adult in millimetres for each frame of a line. A body
 * without such a jaw ties `dialogueActivity` to its own channels.
 */
export function dialogueEnvelopeJaws(
  levels: ArrayLike<number>,
  range?: IAutoMovieDialogueActivityRange,
): number[] {
  return dialogueActivity(levels, range).map(
    (activity): number => activity * DIALOGUE_JAW_OPENING_MM,
  );
}
