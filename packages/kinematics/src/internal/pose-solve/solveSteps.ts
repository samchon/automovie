import { takeStaged } from "../staged-answers/takeStaged";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseState } from "./IPoseState";
import type { ISolvedSteps } from "./ISolvedSteps";
import { compareMisses } from "./compareMisses";
import { comparePoses } from "./comparePoses";
import { movePose } from "./movePose";
import { prepareSeries } from "./prepareSeries";
import { readState } from "./readState";
import { stepRanks } from "./stepRanks";

/**
 * Take steps from the ranked program until none improves.
 *
 * Each step stays in a box that grows with success and shrinks without it. First the wishes
 * are gathered: a step is judged by all that they miss together. When each is within its
 * tolerance or nothing is gained that way any more, the order of the ranks judges, and the
 * search goes on from there. A pose that is a little worse is allowed once, because along a
 * curved contact a step often pays with the next one. Where a step for a weak wish has moved a
 * stronger one, a second one brings that back before the pose is judged. Where the program has
 * no answer, the best pose so far is given and the problem tells why.
 *
 * It follows the trust region of MuJoCo and of Momentum in the way the box changes. The step
 * that restores is the correction of second order of R. Fletcher, "Second order corrections
 * for non-differentiable optimization", 1982, which is known by its rule and was not opened.
 *
 * @reference google-deepmind/mujoco da8449a12f4ced1b41fbb8418b863ef437037957 (Apache-2.0),
 * `python/mujoco/minimize.py`, `least_squares`: the method.
 * @reference facebookresearch/momentum fbe46119a0150c419b0bc2ec9f1769049b00a0a5 (MIT),
 * `momentum/solver/trust_region_qr.cpp`: the method.
 */
export function solveSteps(
  problem: IPoseProblem,
  start: IPoseState,
  limit: number,
  spared?: ReadonlyMap<number, readonly number[]>,
): ISolvedSteps {
  const { freedoms, ranks, findings } = problem;
  const wishes: number = ranks.filter(({ phase }) => phase <= 2).length;
  const series = prepareSeries(freedoms);
  const largest = (step: Float64Array, of: "width" | "step"): number =>
    step.reduce(
      (most: number, change: number, unknown: number): number => (change === 0
        ? most
        : Math.max(most, Math.abs(change) / freedoms[unknown]![of])),
      0,
    );

  /** The best by the order of the ranks, whatever judged on the way. */
  let answer: IPoseState = start;
  let rounds: number = 0;
  let settled: boolean = false;
  let eased: boolean = false;
  for (const gathered of [wishes, 0]) {
    let [best, now]: [IPoseState, IPoseState] = [answer, answer];
    let radius: number = 1;
    let failures: number = 0;
    let before: number = Infinity;
    settled = false;
    eased = false;
    series(null);
    // Wishes that are all within their tolerance have nothing left to gather.
    while (
      rounds < limit &&
      (gathered === 0 ||
      best.misses.slice(0, wishes).some((
      { most },
    ) => most > 1))
    ) {
      ++rounds;
      const asked = takeStaged(stepRanks(problem, now, radius, null), findings);
      if (asked === null)
        return { state: answer, rounds, settled: false, eased: false };
      const { promised } = asked;
      const gains: boolean = compareMisses(promised, best.misses, gathered) > 0;
      const within: boolean = now.misses.every(({ most }) => most <= 1);
      const factor: number = series(within ? asked.step : null);
      const { least, most: greatest } = now.box;
      const step: Float64Array = asked.step.map(
        (change: number, unknown: number): number =>
          Math.min(
            Math.max(factor * change, least[unknown]!),
            greatest[unknown]!,
          ),
      );
      const [way, far]: [number, number] = [
        largest(step, "width"),
        largest(step, "step"),
      ];
      let trial: IPoseState = readState(
        problem,
        movePose(problem, now.pose, step),
        spared,
      );

      const open: number = best.misses.findIndex(({ most }) => most > MET);
      const serves: number = open < 0 ? ranks.length : open;
      const improves: boolean = open < 0
        ? trial.ease.cost < best.ease.cost
        : trial.misses[open]!.sum < best.misses[open]!.sum;
      if (
        serves > 0 &&
        rounds < limit &&
        improves &&
        trial.misses.slice(0, serves).some((
        { most },
      ) => most > MET)
      ) {
        ++rounds;
        const back = takeStaged(
          stepRanks(problem, trial, radius, serves),
          findings,
        );
        if (back !== null)
          trial =
            readState(problem, movePose(problem, trial.pose, back.step), spared);
      }
      if (comparePoses(trial, answer, 0)) answer = trial;

      const better: boolean = comparePoses(trial, best, gathered);
      const small: boolean = way <= SMALL && !gains;
      const misses: boolean = best.misses.slice(0, wishes).some(
        ({ most }) => most > 1,
      );
      if (!gains && !small && !better && misses && now === best) {
        // Nothing is promised here. By their order, a shorter step may still find something.
        if (gathered > 0) break;
        radius = Math.min(radius, far) / 4;
        if (radius < SHORTEST) {
          settled = true;
          break;
        }
        continue;
      }
      const shrinks: boolean = within &&
        trial.misses.every(({ most }) => most <= 1) &&
        way < TOUCHES * before;
      before = within ? way : Infinity;
      if (better || shrinks) {
        best = trial;
        failures = 0;
        if (far >= TOUCHES * radius) radius = Math.min(1, 2 * radius);
      } else if (!small && ++failures >= 2) {
        failures = 0;
        now = best;
        radius = Math.min(radius, far) / 4;
        series(null);
        if (radius < SHORTEST) {
          settled = true;
          break;
        }
        continue;
      }
      now = trial;
      if (small) {
        settled = true;
        if (compareMisses(trial.misses, best.misses, 0) >= 0) best = trial;
        eased = compareMisses(best.misses, answer.misses, 0) >= 0;
        break;
      }
    }
    // An even series may end a little dearer than its cheapest pose and meets the wishes better.
    if (compareMisses(best.misses, answer.misses, 0) >= 0) answer = best;
  }
  return { state: answer, rounds, settled, eased };
}

/** Tolerances within which a whole rank counts as met. */
const MET: number = 0.1;

/** Part of its width below which a step is small. */
const SMALL: number = 1e-3;

/** Part of the longest step below which no step is tried any more. */
const SHORTEST: number = 2e-3;

/** Part of the box from which a step counts as held back by it. */
const TOUCHES: number = 0.9;
