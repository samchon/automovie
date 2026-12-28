import type {
  AutoMovieResolvedNumbers,
  IAutoMovieStagedCurve,
  IAutoMovieStagingPaceEased,
} from "@automovie/interface";

import type { AutoMovieKinematicsEasedStep } from "../../services/AutoMovieKinematicsEasedStep";
import { prepareEasedStep } from "../path-timing/prepareEasedStep";
import { readEasedStep } from "../path-timing/readEasedStep";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { takeStaged } from "../staged-answers/takeStaged";
import type { IBaseKey } from "./IBaseKey";
import type { ICurveKnot } from "./ICurveKnot";
import type { IPacedWay } from "./IPacedWay";
import { fadeRate } from "./fadeRate";

/**
 * Join keys by one rise and one fall of the speed each.
 *
 * A rate that is there at a key runs out up to the next one, and the step does the rest of
 * the way beside it. So the next key is met by the step alone, at the share that is stated
 * or that gives the stated rate there. Behind the last key the step runs on to its end.
 *
 * Each cubic piece is written directly from the eased step's exact value, slope, curvature
 * and constant jerk together with the cubic run-out of any incoming rate. Writing the
 * polynomial directly avoids Hermite re-fit cancellation such as a negative curvature
 * roundoff on a rest-to-rest opening piece.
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
  let current: ICurveKnot = {
    second: first.second,
    value: first.value,
    rate: first.rate ?? from,
  };
  const width: number = first.value.length;
  const times: number[] = [first.second];
  const coefficients: number[] = [];
  const shape = prepareEasedStep(peak);
  let shared: AutoMovieKinematicsEasedStep.IStep | null = null;
  let last: number | null = null;
  for (let index: number = 1; index < keys.length; ++index) {
    const key: IBaseKey = keys[index]!;
    const { second, value, rate }: ICurveKnot = current;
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

    const end: number = index === keys.length - 1 ? 1 / step.share : 1;
    // Only the run-out of an incoming rate changes cubic at half time.
    // Splitting a single rise there would add an unnecessary knot.
    const fade: boolean = rate.some((speed: number): boolean => speed !== 0);
    const bends: number[] = [1, step.bends[0] / step.share, step.bends[1] / step.share]
      .concat(fade ? [0.5] : [])
      .filter((time: number): boolean => time > 0 && time < end)
      .sort((a: number, b: number): number => a - b);
    const spanTimes: number[] = [0];
    for (const time of bends)
      if (time !== spanTimes.at(-1)) spanTimes.push(time);
    spanTimes.push(end);

    const pace: number = step.share / seconds;
    const paceSquared: number = pace * pace;
    const paceCubed: number = pace * paceSquared;
    const invSeconds: number = 1 / seconds;
    const invSecondsSquared: number = invSeconds * invSeconds;
    const scales: readonly number[] = left.map((amount: number): number => amount / step.done);

    for (let piece: number = 0; piece < spanTimes.length - 1; ++piece) {
      const t0: number = spanTimes[piece]!;
      const t1: number = spanTimes[piece + 1]!;
      times.push(t1 === 1 ? key.second : second + t1 * seconds);
      const s0: number = t0 * step.share;
      const sMid: number = ((t0 + t1) / 2) * step.share;
      const [stepValue, stepSpeed, stepAccel] = readEasedStep(step, s0);
      const third: number = sMid < step.bends[0]
        ? step.thirds[0]
        : sMid < step.bends[1]
          ? step.thirds[1]
          : step.thirds[2];
      const tMid: number = (t0 + t1) / 2;
      let kept0: number;
      let kept1: number;
      let kept2: number;
      let kept3: number;
      if (tMid >= 1) {
        kept0 = 0.5;
        kept1 = 0;
        kept2 = 0;
        kept3 = 0;
      } else if (tMid < 0.5) {
        kept0 = t0 - (2 / 3) * t0 * t0 * t0;
        kept1 = 1 - 2 * (t0 * t0);
        kept2 = -4 * t0;
        kept3 = -4;
      } else {
        const rest: number = 1 - t0;
        kept0 = 0.5 - (2 / 3) * rest * rest * rest;
        kept1 = 2 * (rest * rest);
        kept2 = -4 * rest;
        kept3 = 4;
      }
      for (let c: number = 0; c < width; ++c) {
        const begin: number = value[c]!;
        const startRate: number = rate[c]!;
        const scale: number = scales[c]!;
        const hasRate: boolean = startRate !== 0;
        const c0: number = begin + (hasRate ? startRate * seconds * kept0 : 0) + scale * stepValue;
        // Preserve signed zero (-0) entry slope at t0 = 0 when stepSpeed === 0.
        const c1: number = stepSpeed === 0
          ? startRate * kept1
          : startRate * kept1 + scale * stepSpeed * pace;
        const c2: number = ((hasRate ? startRate * invSeconds * kept2 : 0) + scale * stepAccel * paceSquared) / 2;
        const c3: number = ((hasRate ? startRate * invSecondsSquared * kept3 : 0) + scale * third * paceCubed) / 6;
        coefficients.push(c0, c1, c2, c3);
      }
    }

    const [doneEnd, speedEnd] = readEasedStep(step, end > 1 ? 1 : step.share);
    const [runEnd, slowsEnd] = fadeRate(end);
    const endRate: number[] = rate.map(
      (begin: number, c: number): number => begin * slowsEnd + scales[c]! * speedEnd * pace,
    );
    current = end > 1
      ? {
          second: second + end * seconds,
          value: value.map(
            (begin: number, c: number): number => begin + rate[c]! * seconds * runEnd + scales[c]! * doneEnd,
          ),
          rate: endRate,
        }
      : { second: key.second, value: key.value, rate: endRate };
    last = seconds * end;
  }
  return {
    way: times.length > 1
      ? {
          kind,
          width: width as IAutoMovieStagedCurve["width"],
          times: Float64Array.from(times),
          coefficients: Float64Array.from(coefficients),
        }
      : null,
    end: current,
    last,
  };
}
