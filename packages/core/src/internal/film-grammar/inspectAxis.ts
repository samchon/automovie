import type {
  IAutoMovieGrammarDiagnostic,
  IAutoMovieNormalizedGrammarShot,
} from "@automovie/interface";

import type { ScreenSign } from "./ScreenSign";
import { actionAxisSide } from "./actionAxisSide";
import { crossesActionAxisOnScreen } from "./crossesActionAxisOnScreen";

/**
 * Files an axis finding when an unseen cut puts the camera across the axis.
 */
export function inspectAxis(
  diagnostics: IAutoMovieGrammarDiagnostic[],
  previous: IAutoMovieNormalizedGrammarShot,
  incoming: IAutoMovieNormalizedGrammarShot,
): void {
  if (
    previous.actionAxis === null ||
    incoming.actionAxis === null ||
    previous.actionAxis[0] !== incoming.actionAxis[0] ||
    previous.actionAxis[1] !== incoming.actionAxis[1] ||
    crossesActionAxisOnScreen(previous) ||
    crossesActionAxisOnScreen(incoming)
  )
    return;
  const previousSide: ScreenSign = actionAxisSide(previous, "end");
  const incomingSide: ScreenSign = actionAxisSide(incoming, "start");
  if (previousSide === 0 || incomingSide === 0 || previousSide === incomingSide)
    return;
  const halfPlane: string = previousSide > 0 ? "positive" : "negative";
  diagnostics.push({
    code: "grammar-axis-crossed",
    severity: "error",
    shot: incoming.id,
    previousShot: previous.id,
    fact: `cut "${previous.id}" -> "${incoming.id}" moves the camera from the ${halfPlane} to the ${halfPlane === "positive" ? "negative" : "positive"} half-plane of axis "${previous.actionAxis[0]}"-"${previous.actionAxis[1]}"`,
    impact:
      "the unseen axis crossing reverses established left-right geography",
    recovery: `keep camera "${incoming.id}" on the ${halfPlane} half-plane, show the crossing on screen, insert a neutral shot on the action axis, or mark axis-cross`,
  });
}
