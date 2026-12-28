import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPhase,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { sayAddress } from "../moment-times/sayAddress";
import { saySeconds } from "../moment-times/saySeconds";
import { bearingBody } from "./bearingBody";
import { cutFinding } from "./cutFinding";
import { greatestSum } from "./greatestSum";
import { shareCurve } from "./shareCurve";

/**
 * One finding for each group of relations whose stated shares of one body are more than
 * the whole at any second, and one for each share that nothing states.
 *
 * A group that goes on over several phases is named once, in its first phase with too much
 * and at the second of the greatest sum there.
 *
 * @param seconds The second of each moment after near ones were joined.
 */
export function checkLoads(
  { bodies, statements }: IAutoMovieResolvedStaging,
  phases: readonly IAutoMovieResolvedPhase[],
  seconds: Float64Array,
): readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] {
  const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
  const told: Set<string> = new Set();
  for (const { interval, relations } of phases) {
    // A curve needs a length to be written, and in a still pose its first value is read.
    const written: IAutoMovieMotionInterval = interval.end > interval.start
      ? interval
      : { start: interval.start, end: interval.start + 1 };
    const shares: Map<number, IStatedShares> = new Map();
    for (const index of relations) {
      const curve: IAutoMovieStagedCurve | null | undefined = shareCurve(
        statements[index],
        seconds,
        written,
      );
      if (curve === undefined) continue;
      if (curve === null) {
        silent(index);
        continue;
      }
      const body: number = bearingBody(statements[index], bodies);
      if (body < 0) continue;
      const stated: IStatedShares = shares.get(body) ?? { curves: [], of: [] };
      stated.curves.push(curve);
      stated.of.push(index);
      shares.set(body, stated);
    }
    for (const [body, { curves, of }] of shares) {
      const key: string = `${body}:${of.join()}`;
      if (told.has(key)) continue;
      const { sum, second }: { readonly sum: number; readonly second: number } = greatestSum(
        curves,
        { ...written, end: interval.end },
        1 + SUM_ROUNDING,
      );
      if (sum <= 1 + SUM_ROUNDING) continue;
      told.add(key);
      errors.push(cutFinding({
        kind: "conflict",
        value: sum,
        expected: "Shares of one load that are 1 together at most",
        reason: `At ${saySeconds(second)} ${of.map((index: number): string => sayAddress(statements[index].address)).join(", ")} bear ${Number(sum.toPrecision(6))} of the load of body "${bodies[body].id}" together.`,
        fix: "State smaller shares, or name the body that bears as the first frame of its relation.",
      }));
    }
  }
  return errors;

  function silent(index: number): void {
    if (told.has(`${index}`)) return;
    told.add(`${index}`);
    errors.push(cutFinding({
      kind: "missing",
      value: null,
      expected: "A key of the share at a moment that comes",
      reason: `No key of the share of the load in ${sayAddress(statements[index].address)} has a second, so nothing states it.`,
      fix: "State a key at a moment that happens, or a plain number.",
    }));
  }
}

/** Part by which a sum of shares may pass 1 through the rounding of its numbers. */
const SUM_ROUNDING = 1e-9;

/** The stated shares of one body in a phase, with the relations that state them. */
interface IStatedShares {
  readonly curves: IAutoMovieStagedCurve[];
  readonly of: number[];
}
