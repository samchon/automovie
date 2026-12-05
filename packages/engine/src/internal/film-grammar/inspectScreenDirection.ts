import type {
  IAutoMovieGrammarDiagnostic,
  IAutoMovieGrammarSubjectObservation,
  IAutoMovieNormalizedGrammarShot,
} from "@automovie/interface";

import type { ScreenSign } from "./ScreenSign";
import { screenMotionDirection } from "./screenMotionDirection";

/**
 * Files a finding when the shared subject's screen motion reverses at a cut.
 */
export function inspectScreenDirection(
  diagnostics: IAutoMovieGrammarDiagnostic[],
  previous: IAutoMovieNormalizedGrammarShot,
  incoming: IAutoMovieNormalizedGrammarShot,
  outgoing: IAutoMovieGrammarSubjectObservation,
  arriving: IAutoMovieGrammarSubjectObservation,
): void {
  const outgoingDirection: ScreenSign = screenMotionDirection(
    previous,
    outgoing,
  );
  const incomingDirection: ScreenSign = screenMotionDirection(
    incoming,
    arriving,
  );
  if (
    outgoingDirection === 0 ||
    incomingDirection === 0 ||
    outgoingDirection === incomingDirection
  )
    return;
  diagnostics.push({
    code: "grammar-screen-direction",
    severity: "error",
    shot: incoming.id,
    previousShot: previous.id,
    fact: `"${outgoing.id}" moves screen-${outgoingDirection > 0 ? "right" : "left"} in "${previous.id}" then screen-${incomingDirection > 0 ? "right" : "left"} in "${incoming.id}"`,
    impact:
      "the reversal can read as the subject turning around or changing destination",
    recovery: `keep "${outgoing.id}" moving screen-${outgoingDirection > 0 ? "right" : "left"}, cross the camera visibly, or insert a neutral head-on shot`,
  });
}
