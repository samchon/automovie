import { takeStaged } from "../staged-answers/takeStaged";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseState } from "./IPoseState";
import type { ISolvedSteps } from "./ISolvedSteps";
import { MET } from "./MET";
import { SMALL } from "./SMALL";
import { bringBack } from "./bringBack";
import { closeIn } from "./closeIn";
import { compareMisses } from "./compareMisses";
import { comparePoses } from "./comparePoses";
import { isMet } from "./isMet";
import { keepPosture } from "./keepPosture";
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
 * curved contact a step often pays with the next one. What a step has taken from the wishes
 * that were met is brought back before the pose is judged. Where the program has no answer,
 * the best pose so far is given and the problem tells why.
 *
 * Each of these steps also eases the pose, which can hide that a wish could still be met. So
 * when the box has become too small, the shortest steps toward the wishes have the last word.
 *
 * @param contradicts Whether the start meets the stronger wishes and what it misses contradicts
 *   them. No pose serves all of them then, so the order of the ranks judges from the first step.
 * @param foresees Whether a step that is not cut in the joints of a wish tells which wishes for joints the
 *   stronger ones contradict. These joints count whole from that step on. Told only by the pose in which the
 *   steps end, a leg has turned about its own length by then.
 * @reference [MuJoCo](https://github.com/google-deepmind/mujoco): trust-region least-squares step control.
 * @reference [Momentum](https://github.com/facebookresearch/momentum): trust-region QR solver step acceptance.
 */
export function solveSteps(
  initialProblem: IPoseProblem,
  initialStart: IPoseState,
  initialLimit: number,
  spared?: ReadonlyMap<number, readonly number[]>,
  initialContradicts: boolean = false,
  initialForesees: boolean = false,
): ISolvedSteps {
  let problem: IPoseProblem = initialProblem;
  let start: IPoseState = initialStart;
  let limit: number = initialLimit;
  let contradicts: boolean = initialContradicts;
  let foresees: boolean = initialForesees;
  let priorRounds: number = 0;
  let sharedProblem: IPoseProblem | undefined;

  outer: for (;;) {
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
    let stopped: ISolvedSteps["stopped"] = "rounds";
    let eased: boolean = false;
    /** Whether a step is still to tell which wishes the stronger ones contradict. */
    let isOpen: boolean = foresees;
    for (const gathered of contradicts ? [0] : [wishes, 0]) {
      let [best, now]: [IPoseState, IPoseState] = [answer, answer];
      let radius: number = 1;
      let failures: number = 0;
      let before: number = Infinity;
      stopped = "rounds";
      eased = false;
      series(null);
      /** Whether the shortest steps still find a better pose. If not, it tells how the search has ended. */
      const closesIn = (): boolean => {
        const found = closeIn(
          problem,
          best,
          () => false,
          1,
          limit - rounds,
          spared,
        );
        rounds += found.rounds;
        if (comparePoses(found.state, best, gathered)) {
          [best, now, radius] = [found.state, found.state, SHORTEST];
          return true;
        }
        const { promised } = found;
        if (promised !== null)
          stopped =
            compareMisses(promised, best.misses, gathered) > 0 ? "stalled" : "settled";
        // Without a step either nothing was missed, or there was no round or no answer left for one.
        else if (best.misses.every(({ most }) => isMet(most)))
          stopped = "settled";
        return false;
      };
      // Wishes that are all within their tolerance have nothing left to gather.
      while (
        rounds < limit &&
        (gathered === 0 ||
        best.misses.slice(0, wishes).some(({ most }) => !isMet(most)))
      ) {
        ++rounds;
        const asked = takeStaged(stepRanks(problem, now, radius, null), findings);
        if (asked === null)
          return {
            state: answer,
            rounds: priorRounds + rounds,
            stopped: "rounds",
            eased: false,
            ...(sharedProblem === undefined ? {} : { shared: sharedProblem }),
          };
        const { promised } = asked;
        if (isOpen) {
          const shared: IPoseProblem = keepPosture(
            problem,
            { rows: now.rows, misses: promised },
            asked.missed,
          );
          // A joint that the greatest length of a step cuts misses its wish for that alone.
          const isCut = (unknown: number): boolean => Math.abs(asked.step[unknown]!) >=
            TOUCHES * radius * freedoms[unknown]!.step;
          if (shared !== problem && ![...shared.posture!.joints].some(isCut)) {
            priorRounds += rounds;
            sharedProblem = shared;
            start = readState(shared, now.pose, spared, true);
            limit -= rounds;
            problem = shared;
            contradicts = true;
            foresees = false;
            continue outer;
          }
          // At extension the first step can correct a lateral miss without
          // revealing the bend that a shorter reach will require.
          isOpen = shared !== problem || largest(asked.step, "step") >= TOUCHES * radius ||
            promised.some(({ most }, rank) => rank < wishes && !isMet(most));
        }
        const gains: boolean = compareMisses(promised, best.misses, gathered) > 0;
        const within: boolean = now.misses.every(({ most }) => isMet(most));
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
          true,
        );

        const agrees: boolean = promised.slice(0, wishes).every(({ most }) =>
          isMet(most),
        );
        const back = bringBack(
          problem,
          best,
          trial,
          agrees,
          radius,
          limit - rounds,
          spared,
        );
        rounds += back.rounds;
        trial = back.state;
        if (comparePoses(trial, answer, 0)) answer = trial;

        const better: boolean = comparePoses(trial, best, gathered);
        const small: boolean = way <= SMALL && !gains;
        const misses: boolean = best.misses.slice(0, wishes).some(
          ({ most }) => !isMet(most),
        );
        if (!gains && !small && !better && misses && now === best) {
          // Nothing is promised here. By their order, a shorter step may still find something.
          if (gathered > 0) break;
          radius = Math.min(radius, far) / 4;
          if (radius < SHORTEST && !closesIn()) break;
          continue;
        }
        const shrinks: boolean = within &&
          trial.misses.every(({ most }) => isMet(most)) &&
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
          if (radius < SHORTEST && !closesIn()) break;
          continue;
        }
        now = trial;
        if (small) {
          stopped = "settled";
          if (standsFor(trial, best)) best = trial;
          eased = standsFor(best, answer);
          if (eased) answer = best;
          break;
        }
      }
      // An even series may end a little dearer than its cheapest pose and meets the wishes better.
      if (compareMisses(best.misses, answer.misses, 0) >= 0) answer = best;
    }
    return {
      state: answer,
      rounds: priorRounds + rounds,
      stopped,
      eased,
      ...(sharedProblem === undefined ? {} : { shared: sharedProblem }),
    };
  }
}

/**
 * Whether a pose on which the steps have settled stands for one that they passed.
 *
 * A pose on the way may leave a stronger rank open by a tenth of a tolerance, and a weaker one then seems to
 * miss less. So it is no better where no rank of the settled pose misses more than that beyond it.
 */
function standsFor(settled: IPoseState, passed: IPoseState): boolean {
  return compareMisses(settled.misses, passed.misses, 0) >= 0 ||
    settled.misses.every(({ most }, rank) => most <= passed.misses[rank]!.most + MET);
}

/** Part of the longest step below which no step is tried any more. */
const SHORTEST: number = 2e-3;

/** Part of the box from which a step counts as held back by it. */
const TOUCHES: number = 0.9;
