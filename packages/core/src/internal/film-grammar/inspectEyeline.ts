import type {
  IAutoMovieGrammarDiagnostic,
  IAutoMovieGrammarSubjectObservation,
  IAutoMovieNormalizedGrammarShot,
} from "@automovie/interface";

import type { IScreenRelation } from "./IScreenRelation";
import type { ScreenSign } from "./ScreenSign";
import { relativeScreenDirection } from "./relativeScreenDirection";
import { screenRelation } from "./screenRelation";

/**
 * Files an eyeline finding when a reverse or a continuation of the outgoing
 * primary subject's gaze reads the wrong way on screen.
 */
export function inspectEyeline(
  diagnostics: IAutoMovieGrammarDiagnostic[],
  previous: IAutoMovieNormalizedGrammarShot,
  incoming: IAutoMovieNormalizedGrammarShot,
): void {
  if (previous.primarySubject === null || incoming.primarySubject === null)
    return;
  const outgoing: IAutoMovieGrammarSubjectObservation =
    previous.subjectById.get(previous.primarySubject)!;
  if (outgoing.eyeline === null) return;
  const targetId: string = outgoing.eyeline.target;
  const incomingLooker: IAutoMovieGrammarSubjectObservation | undefined =
    incoming.subjectById.get(incoming.primarySubject);
  if (incomingLooker === undefined || incomingLooker.eyeline === null) return;
  const incomingTargetId: string = incomingLooker.eyeline.target;
  const reverse: boolean =
    incomingLooker.id === targetId && incomingTargetId === outgoing.id;
  const continuation: boolean =
    incomingLooker.id === outgoing.id && incomingTargetId === targetId;
  if (reverse === false && continuation === false) return;
  const outgoingSide: IScreenRelation = relativeScreenDirection(
    previous.camera.end,
    outgoing.end,
    outgoing.eyeline.end,
  );
  const incomingSide: IScreenRelation = relativeScreenDirection(
    incoming.camera.start,
    incomingLooker.start,
    incomingLooker.eyeline.start,
  );
  const expectedMultiplier: number = reverse ? -1 : 1;
  function matches(
    outgoingValue: ScreenSign,
    incomingValue: ScreenSign,
  ): boolean {
    return (
      outgoingValue === 0 ||
      incomingValue === 0 ||
      incomingValue === outgoingValue * expectedMultiplier
    );
  }
  if (
    matches(outgoingSide.horizontal, incomingSide.horizontal) &&
    matches(outgoingSide.vertical, incomingSide.vertical)
  )
    return;
  diagnostics.push({
    code: "grammar-eyeline",
    severity: "warning",
    shot: incoming.id,
    previousShot: previous.id,
    fact: `eyeline "${outgoing.id}" -> "${targetId}" reads ${screenRelation(outgoingSide)}, but incoming "${incomingLooker.id}" -> "${incomingTargetId}" reads ${screenRelation(incomingSide)} instead of the ${reverse ? "opposite" : "same"} screen relation`,
    impact:
      "the reverse relative screen position breaks the established eyeline match",
    recovery: `place camera "${incoming.id}" on the prior eyeline half-plane, insert a neutral look shot, or mark eyeline-break`,
  });
}
