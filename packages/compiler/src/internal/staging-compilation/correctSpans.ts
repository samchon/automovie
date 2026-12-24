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
import { cutSpans } from "./cutSpans";
import { planSpans } from "./planSpans";
import { playMovement } from "./playMovement";
import { solveSpan } from "./solveSpan";

/**
 * Correct what one step may move until no further solve would mend anything.
 *
 * Each round tests the movement as it would be played, chooses what is solved and lays the
 * difference on the movement. Within the step a correction never lies on another one of the
 * same joints: the spans are united first and are solved again from what was there before
 * the step.
 *
 * It ends by itself, because each time between two solved seconds is halved a counted number
 * of times, and spans grow a counted number of times. What is then left is told.
 *
 * @param step Number of the step. What earlier ones have finished is read and not moved.
 * @param targets The poses through which the movement was led.
 * @param growths How often a span may still grow after it was chosen first.
 */
export function correctSpans(
  timed: ITimed,
  start: IMovement,
  step: number,
  targets: readonly IPosedTarget[],
  growths: number,
): IAutoMovieStagingResult<ICorrected> {
  const ids: readonly string[] = timed.staging.bodies.map(({ id }) => id);
  let works: readonly ISpanWork[] = [];
  let movement: IMovement = start;
  for (let grown: number = 0; ; ) {
    const checked: IAutoMovieStagingResult<AutoMovieKinematicsBaseChecking.IChecked> = checkMovement(timed, movement);
    if (!checked.success) return checked;
    const spans: readonly IAutoMovieResolvedSpan[] = cutSpans(timed, step, checked.value);
    const plan: ReturnType<typeof planSpans> = planSpans(works, spans, checked.value, grown < growths, ids);
    if (plan.works === null)
      return { success: true, value: { movement, works, checked: checked.value, grown, rounds: plan.ended } };
    if (plan.grown) ++grown;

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
