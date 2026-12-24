import type {
  IAutoMovieResolvedDuration,
  IAutoMovieResolvedMoment,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { ILeg } from "./ILeg";
import { addressKey } from "./addressKey";
import { momentKeys } from "./momentKeys";

/**
 * Give each change of a lock a moment of its own in a new reading.
 *
 * Every other end of a leg is a moment of the staging. A lock with a condition changes at a second
 * that nobody has named, so its moments stand behind all others, each tied to the change before it.
 *
 * @returns The staging with them, and the leg in which they have passed. A leg that only locks have
 *   ended begins at the first of those that changed there.
 */
export function markLocks(
  staging: IAutoMovieResolvedStaging,
  leg: ILeg,
): { readonly staging: IAutoMovieResolvedStaging; readonly leg: ILeg } {
  if (leg.locks.length === 0) return { staging, leg };
  const statements: ReadonlyMap<string, IAutoMovieResolvedStatement> = new Map(
    staging.statements.map((one) => [addressKey(one.address), one]),
  );
  const moments: IAutoMovieResolvedMoment[] = [...staging.moments];
  const durations: IAutoMovieResolvedDuration[] = [...staging.durations];
  const begin: number = leg.passed.get(momentKeys(staging)[0]!)!;
  const last: Map<string, { readonly moment: number; readonly second: number }> = new Map();
  const marked: { readonly moment: number; readonly second: number }[] = [];
  for (const { lock, second } of leg.locks) {
    const resolved: IAutoMovieResolvedStatement | undefined = statements.get(
      lock,
    );
    if (resolved === undefined) continue;
    const { address } = resolved;
    const before: { readonly moment: number; readonly second: number } = last.get(lock) ??
      { moment: 0, second: begin };
    const mark = { moment: moments.length, second };
    const seconds: number = second - before.second;
    moments.push({
      statement: address,
      side: "at",
      second: null,
      between: null,
      shift: 0,
    });
    durations.push({
      from: before.moment,
      to: mark.moment,
      least: seconds,
      most: seconds,
      prefers: null,
      statement: address,
      limit: null,
    });
    last.set(lock, mark);
    marked.push(mark);
  }
  const whole: IAutoMovieResolvedStaging = { ...staging, moments, durations };
  const keys: readonly string[] = momentKeys(whole);
  const passed: ReadonlyMap<string, number> = new Map([
    ...leg.passed,
    ...marked.map(({ moment, second }): readonly [string, number] => [keys[moment]!, second]),
  ]);
  const by: number | undefined = marked.find(
    ({ second }) => second === leg.second,
  )?.moment;
  return {
    staging: whole,
    leg: { ...leg, passed, by: leg.by ?? (by === undefined ? null : keys[by]!) },
  };
}
