import type { IAutoMovieStagingHeld, IAutoMovieStagingReportRound, IAutoMovieStagingResult } from "@automovie/interface";

import type { ICorrected } from "./ICorrected";
import type { IMassAsked } from "./IMassAsked";
import type { IMovement } from "./IMovement";
import type { IPosedTarget } from "./IPosedTarget";
import type { ITimed } from "./ITimed";
import { SPAN_GROWTHS } from "./SPAN_GROWTHS";
import { correctSpans } from "./correctSpans";
import { findTipped } from "./findTipped";
import { moveMasses } from "./moveMasses";

/** How often the masses of one step are moved again after its joints were corrected. */
const ROUNDS: number = 2;

/** A corrected movement with what stood against the places of its masses. */
interface IBalanced extends ICorrected {
  readonly held: readonly IAutoMovieStagingHeld[];
}

/**
 * Move the masses of one step and correct its joints, until the contacts bear both.
 *
 * The joints change where the mass lies and what they turn, and the mass changes where the
 * joints have to reach. So the masses are moved again over the corrected joints, but only while
 * something tips over: a load that lies elsewhere and still inside of the contacts breaks
 * nothing. Each round begins at the same movement, so no correction lies on another one. How
 * often spans may grow is counted over all rounds together.
 *
 * @param start The movement through the targets of the step.
 */
export function balanceStep(
  timed: ITimed,
  start: IMovement,
  step: number,
  targets: readonly IPosedTarget[],
): IAutoMovieStagingResult<IBalanced> {
  let asked: readonly IMassAsked[] = [];
  let read: IMovement = start;
  let grown: number = 0;
  for (let round: number = 0; ; ++round) {
    const moved: ReturnType<typeof moveMasses> = moveMasses(timed, start, read.pieces, step, targets, asked);
    if (!moved.success) return moved;
    const corrected: IAutoMovieStagingResult<ICorrected> = correctSpans(
      timed,
      moved.value.movement,
      step,
      targets,
      SPAN_GROWTHS - grown,
    );
    if (!corrected.success) return corrected;
    grown += corrected.value.grown;
    const answer: IBalanced = { ...corrected.value, held: moved.value.held };
    const tipped: ReturnType<typeof findTipped> = findTipped(timed, step, answer.checked, asked);
    const isMoved: boolean = tipped.violations.some(({ bodies }) =>
      answer.movement.masses.some((mass) => mass.bodies.some((body) => bodies.includes(body))),
    );
    if (tipped.violations.length === 0 || (!isMoved && tipped.asked.length === 0)) return { success: true, value: answer };
    if (round === ROUNDS)
      return { success: true, value: { ...answer, rounds: [...answer.rounds, stopped(timed, tipped)] } };
    asked = tipped.asked;
    read = answer.movement;
  }
}

/** Tell what still tips over when the rounds were used up. */
function stopped({ staging }: ITimed, { violations }: ReturnType<typeof findTipped>): IAutoMovieStagingReportRound {
  const worst = violations.reduce((one, other) => (other.remains.value < one.remains.value ? other : one));
  return {
    work: "momentum",
    bodies: [...new Set(violations.flatMap(({ bodies }) => Array.from(bodies, (body) => staging.bodies[body]!.id)))],
    interval: {
      start: Math.min(...violations.map(({ interval }) => interval.start)),
      end: Math.max(...violations.map(({ interval }) => interval.end)),
    },
    rounds: ROUNDS,
    remains: worst.remains,
  };
}
