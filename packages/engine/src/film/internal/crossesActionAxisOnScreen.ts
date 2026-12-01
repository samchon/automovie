import type { IAutoMovieNormalizedGrammarShot } from "@automovie/interface";
import { actionAxisSide } from "./actionAxisSide";
import type { Sign } from "./Sign";

/*
 * Whether the camera visibly crosses the shot's own axis between boundaries.
 */
export function crossesActionAxisOnScreen(
  shot: IAutoMovieNormalizedGrammarShot,
): boolean {
  if (shot.actionAxis === null) return false;
  const start: Sign = actionAxisSide(shot, "start");
  const end: Sign = actionAxisSide(shot, "end");
  return start !== 0 && end !== 0 && start !== end;
}
