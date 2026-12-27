import type {
  AutoMovieResolvedNumbers,
  IAutoMovieStagedCurve,
  IAutoMovieStagingPaceEased,
} from "@automovie/interface";

import type { AutoMovieKinematicsEasedStep } from "../../services/AutoMovieKinematicsEasedStep";
import { prepareEasedStep } from "../path-timing/prepareEasedStep";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { takeStaged } from "../staged-answers/takeStaged";
import type { IBaseKey } from "./IBaseKey";
import type { ICurveKnot } from "./ICurveKnot";
import type { IPacedWay } from "./IPacedWay";
import { fadeRate } from "./fadeRate";
import { knotCurve } from "./knotCurve";
import { stepAt } from "./stepAt";

/**
 * Join keys by one rise and one fall of the speed each.
 *
 * A rate that is there at a key runs out up to the next one, and the step does the rest of
 * the way beside it. So the next key is met by the step alone, at the share that is stated
 * or that gives the stated rate there. Behind the last key the step runs on to its end.
 *
 * @param from Rate that is there at the first key. It counts where that key states none.
 * @returns `null` when a step cannot meet its key, which is told.
 */
export function easedWay(
  kind: IAutoMovieStagedCurve["kind"],
  keys: readonly IBaseKey[],
  { peak = 0.5, passes }: AutoMovieResolvedNumbers<IAutoMovieStagingPaceEased>,
  from: readonly number[],
  findings: StagedFinding[],
): IPacedWay | null {
  const first: IBaseKey = keys[0]!;
  const knots: ICurveKnot[] = [
    { second: first.second, value: first.value, rate: first.rate ?? from },
  ];
  const shape = prepareEasedStep(peak);
  let shared: AutoMovieKinematicsEasedStep.IStep | null = null;
  let last: number | null = null;
  for (let index: number = 1; index < keys.length; ++index) {
    const key: IBaseKey = keys[index]!;
    const { second, value, rate }: ICurveKnot = knots.at(-1)!;
    const seconds: number = key.second - second;
    const left: number[] = value.map(
      (begin: number, c: number): number => key.value[c]! - begin - (rate[c]! * seconds) / 2,
    );
    const byShare: boolean = passes !== undefined || key.rate === null;
    const step: AutoMovieKinematicsEasedStep.IStep | null = byShare && shared !== null
      ? shared
      : takeStaged(
          shape(
            byShare
              ? { type: "share", share: passes ?? 1 }
              : { type: "product", product: key.rate![0] === 0 ? 0 : (key.rate![0]! * seconds) / left[0]! },
          ),
          findings,
        );
    if (step === null) return null;
    if (byShare) shared = step;

    const at = (time: number): ICurveKnot => {
      const [done, speed]: readonly [number, number] = stepAt(
        step,
        time * step.share,
      );
      const [run, slows]: readonly [number, number] = fadeRate(time);
      return {
        second: second + time * seconds,
        value: value.map(
          (begin: number, c: number): number => begin + rate[c]! * seconds * run + (left[c]! * done) / step.done,
        ),
        rate: rate.map(
          (begin: number, c: number): number => begin * slows + (left[c]! * speed * step.share) / (step.done * seconds),
        ),
      };
    };
    const end: number = index === keys.length - 1 ? 1 / step.share : 1;
    // Only the run-out of an incoming rate changes cubic at half time.
    // Splitting a single rise there would write its zero curvature twice
    // from independently rounded values and rates.
    const fade: boolean = rate.some((speed: number): boolean => speed !== 0);
    const bends: number[] = [1, step.bends[0] / step.share, step.bends[1] / step.share]
      .concat(fade ? [0.5] : [])
      .filter((time: number): boolean => time < end)
      .sort((a: number, b: number): number => a - b);
    for (const [place, time] of bends.entries())
      if (time !== bends[place -
      1])
      knots.push(at(time));
    const met: ICurveKnot = at(end);
    knots.push(
      end > 1 ? met : { second: key.second, value: key.value, rate: met.rate },
    );
    last = seconds * end;
  }
  return {
    way: knots.length > 1 ? knotCurve(kind, knots) : null,
    end: knots.at(-1)!,
    last,
  };
}
