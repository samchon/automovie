import type { ITimed } from "../leg-solving/ITimed";
import type { IAskedFrame } from "./IAskedFrame";
import { prepareFrameQuestions } from "./prepareFrameQuestions";

/**
 * State wanted frames as goals of one second, in a staging of their own.
 *
 * They stand behind all statements in their order, so the first one has the number of statements of
 * `timed`. No number of another statement or moment changes, and what the others read is not found again.
 */
export function askFrames(
  timed: ITimed,
  second: number,
  asked: readonly IAskedFrame[],
): ITimed {
  return prepareFrameQuestions(timed)(second, asked);
}
