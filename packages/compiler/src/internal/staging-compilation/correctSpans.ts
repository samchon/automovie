import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSpan,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type { AutoMovieKinematicsBaseChecking } from "@automovie/kinematics";

import type { ICorrected } from "./ICorrected";
import type { IMovement } from "./IMovement";
import type { IPosedTarget } from "./IPosedTarget";
import type { ISpanWork } from "./ISpanWork";
import type { ITimed } from "./ITimed";
import { checkMovement } from "./checkMovement";
import { coversSpan } from "./coversSpan";
import { cutSpans } from "./cutSpans";
import { holdLocks } from "./holdLocks";
import { planSpans } from "./planSpans";
import { playMovement } from "./playMovement";
import { solveSpan } from "./solveSpan";
import { tellAt } from "./tellAt";

/**
 * Correct what one step may move until no further solve would mend anything.
 *
 * Each round tests the movement as it would be played, chooses what is solved and lays the
 * difference on the movement. Within the step a correction never lies on another one of the
 * same joints: the spans are united first and are solved again from what was there before
 * the step.
 *
 * It ends by itself, because each time between two solved seconds is divided a counted number
 * of times, and spans grow a counted number of times. What is then left is told. When a solve
 * finds nothing at all, the movement stays as the round before has left it. Of what the joining of
 * a span tells, only that of the corrections which stay is told.
 *
 * @param step Number of the step. What earlier ones have finished is read and not moved.
 * @param targets The poses through which the movement was led.
 * @param growths How often a span may still grow after it was chosen first.
 * @param known Larger spans that earlier rounds of the step have found.
 */
export function correctSpans(
  timed: ITimed,
  start: IMovement,
  step: number,
  targets: readonly IPosedTarget[],
  { growths, known }: { readonly growths: number; readonly known: readonly IAutoMovieResolvedSpan[] },
): IAutoMovieStagingResult<ICorrected> {
  const ids: readonly string[] = timed.staging.bodies.map(({ id }) => id);
  const larger: IAutoMovieResolvedSpan[] = [];
  let works: readonly ISpanWork[] = [];
  let movement: IMovement = start;
  let last: AutoMovieKinematicsBaseChecking.ILast | null = null;
  for (let grown: number = 0; ; ) {
    const looked: ReturnType<typeof checkMovement> = checkMovement(timed, movement, last);
    if (!looked.success) return looked;
    last = looked.value;
    const { checked }: AutoMovieKinematicsBaseChecking.ILast = last;
    const spans: readonly IAutoMovieResolvedSpan[] = cutSpans(timed, step, checked, holdLocks(timed, movement.pieces, new Map()));
    const plan: ReturnType<typeof planSpans> = planSpans(works, spans, checked, grown < growths, ids, known);
    const end = (): IAutoMovieStagingResult<ICorrected> => {
      works.forEach(({ findings }) => findings.forEach(timed.passes.tell));
      return { success: true, value: { movement, works, checked, grown, larger, rounds: plan.ended } };
    };
    if (plan.works === null) return end();
    if (plan.grown) {
      ++grown;
      larger.push(
        ...plan.works.map(({ span }) => span).filter((span) => works.some((one) => one.span !== span && coversSpan(span, one.span))),
      );
    }
    const stop = (failed: Extract<IAutoMovieStagingResult<unknown>, { readonly success: false }>, { span }: ISpanWork): IAutoMovieStagingResult<ICorrected> => {
      failed.errors.forEach(tellAt(timed.passes, ["bodies", span.unknowns[0]!.body]));
      return end();
    };

    const next: ISpanWork[] = [...plan.works];
    for (const [index, work] of plan.works.entries()) {
      if (works.includes(work)) continue;
      const below: IAutoMovieStagingResult<IMovement> = playMovement(timed, {
        ...start,
        corrections: [...start.corrections, ...correctionsOf(next.filter((one) => one !== work))],
      });
      if (!below.success) return stop(below, work);
      const solved: IAutoMovieStagingResult<ISpanWork> = solveSpan(timed, below.value, work, targets);
      if (!solved.success) return stop(solved, work);
      next[index] = solved.value;
    }
    const played: IAutoMovieStagingResult<IMovement> = playMovement(timed, {
      ...start,
      corrections: [...start.corrections, ...correctionsOf(next)],
    });
    if (!played.success) return stop(played, next[0]!);
    works = next;
    movement = played.value;
  }
}

function correctionsOf(works: readonly ISpanWork[]): readonly IAutoMovieResolvedPieces[] {
  return works.flatMap(({ corrections }) => corrections);
}
