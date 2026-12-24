import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSpan,
  IAutoMovieResolvedViolation,
  IAutoMovieStagingReportRound,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type { AutoMovieKinematicsBaseChecking } from "@automovie/kinematics";

import type { ICorrected } from "./ICorrected";
import type { IMovement } from "./IMovement";
import type { IPosedTarget } from "./IPosedTarget";
import type { ISpanWork } from "./ISpanWork";
import type { ITimed } from "./ITimed";
import { checkMovement } from "./checkMovement";
import { cutSpans } from "./cutSpans";
import { planSpans } from "./planSpans";
import { playMovement } from "./playMovement";
import { solveSpan } from "./solveSpan";

/** How often spans may grow again after they were chosen first. */
const ROUNDS: number = 2;

/**
 * Correct what one step may move until no further solve would mend anything.
 *
 * Each round tests the movement as it would be played, chooses what is solved and lays the
 * difference on the movement. Within the step a correction never lies on another one of the
 * same joints: the spans are united first and are solved again from what was there before
 * the step.
 *
 * It ends by itself while no span grows, because each time between two solved seconds is
 * halved a counted number of times. Spans that go on growing end by the number of rounds,
 * and what is then left is told.
 *
 * @param step Number of the step. What earlier ones have finished is read and not moved.
 * @param targets The poses through which the movement was led.
 */
export function correctSpans(
  timed: ITimed,
  start: IMovement,
  step: number,
  targets: readonly IPosedTarget[],
): IAutoMovieStagingResult<ICorrected> {
  let works: readonly ISpanWork[] = [];
  let movement: IMovement = start;
  for (let grown: number = 0; ; ) {
    const checked: IAutoMovieStagingResult<AutoMovieKinematicsBaseChecking.IChecked> = checkMovement(timed, movement);
    if (!checked.success) return checked;
    const spans: readonly IAutoMovieResolvedSpan[] = cutSpans(timed, step, checked.value);
    const plan: ReturnType<typeof planSpans> = planSpans(works, spans, checked.value);
    if (plan === null) return { success: true, value: { movement, works, checked: checked.value, rounds: [] } };
    if (plan.grown && ++grown > ROUNDS + 1)
      return {
        success: true,
        value: { movement, works, checked: checked.value, rounds: [stopped(timed, spans, checked.value)] },
      };

    const next: ISpanWork[] = [...plan.works];
    for (const [index, work] of plan.works.entries()) {
      if (works.includes(work)) continue;
      const below: IAutoMovieStagingResult<IMovement> = playMovement(timed, {
        ...start,
        corrections: [...start.corrections, ...correctionsOf(next.filter((one) => one !== work))],
      });
      if (!below.success) return below;
      const solved: IAutoMovieStagingResult<ISpanWork> = solveSpan(timed, below.value, work, targets);
      if (!solved.success) return solved;
      next[index] = solved.value;
    }
    works = next;
    const played: IAutoMovieStagingResult<IMovement> = playMovement(timed, {
      ...start,
      corrections: [...start.corrections, ...correctionsOf(works)],
    });
    if (!played.success) return played;
    movement = played.value;
  }
}

function correctionsOf(works: readonly ISpanWork[]): readonly IAutoMovieResolvedPieces[] {
  return works.flatMap(({ corrections }) => corrections);
}

/** Tell what still changed when the rounds were used up. */
function stopped(
  { staging }: ITimed,
  spans: readonly IAutoMovieResolvedSpan[],
  { violations }: AutoMovieKinematicsBaseChecking.IChecked,
): IAutoMovieStagingReportRound {
  const open: readonly IAutoMovieResolvedViolation[] = spans.flatMap((span) =>
    Array.from(span.violations, (violation) => violations[violation]!),
  );
  return {
    work: "refinement",
    bodies: Array.from(
      new Set(spans.flatMap(({ unknowns }) => unknowns.map(({ body }) => staging.bodies[body]!.id))),
    ),
    interval: {
      start: Math.min(...spans.map(({ interval }) => interval.start)),
      end: Math.max(...spans.map(({ interval }) => interval.end)),
    },
    rounds: ROUNDS,
    // Distances and angles have no common order, so the miss that comes first is named.
    remains: open[0]!.remains,
  };
}
