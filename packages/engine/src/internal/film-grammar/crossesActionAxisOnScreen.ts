import type { IAutoMovieNormalizedGrammarShot } from "@automovie/interface";

import type { ScreenSign } from "./ScreenSign";
import { actionAxisSide } from "./actionAxisSide";

/**
 * Whether the camera visibly crosses the shot's own axis between boundaries.
 */
export function crossesActionAxisOnScreen(
  shot: IAutoMovieNormalizedGrammarShot,
): boolean {
  if (shot.actionAxis === null) return false;
  const start: ScreenSign = actionAxisSide(shot, "start");
  const end: ScreenSign = actionAxisSide(shot, "end");
  return start !== 0 && end !== 0 && start !== end;
}
