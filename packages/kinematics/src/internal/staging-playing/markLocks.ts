import type {
  IAutoMovieResolvedDuration,
  IAutoMovieResolvedMoment,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingAddress,
} from "@automovie/interface";

import { AutoMovieKinematicsStagingNaming } from "../../services/AutoMovieKinematicsStagingNaming";
import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import type { AutoMovieKinematicsTieCarrying } from "../../services/AutoMovieKinematicsTieCarrying";

/**
 * Give each change of a lock and of the ties of a body, and each touch that ended a leg, a moment of its own in a
 * new reading.
 *
 * Every other end of a leg is a moment of the staging. A lock with a condition and a tie of a rig change
 * at a second that nobody has named, and so do bodies that meet on the way. So these moments stand behind all
 * others. Without a moment at a touch the next leg would begin at the start of the staging,
 * and everything would be solved from there once more.
 *
 * @returns The staging with them, and the leg in which they have passed. A leg that only such changes
 *   have ended begins at the first of those that came there, and one that a touch has ended at the touch.
 */
export function markLocks(
  staging: IAutoMovieResolvedStaging,
  leg: AutoMovieKinematicsStepPlaying.ILeg,
): { readonly staging: IAutoMovieResolvedStaging; readonly leg: AutoMovieKinematicsStepPlaying.ILeg } {
  const ties: readonly AutoMovieKinematicsTieCarrying.ITieChange[] = leg.ties?.changes ??
    [];
  const meets: readonly number[] = leg.meets ?? [];
  if (leg.locks.length === 0 && ties.length === 0 && meets.length === 0)
    return { staging, leg };
  const statements: ReadonlyMap<string, IAutoMovieResolvedStatement> = new Map(
    staging.statements.map((one) => [
      AutoMovieKinematicsStagingNaming.nameAddress(one.address),
      one,
    ]),
  );
  const moments: IAutoMovieResolvedMoment[] = [...staging.moments];
  const durations: IAutoMovieResolvedDuration[] = [...staging.durations];
  const begin: number = leg.passed.get(
    AutoMovieKinematicsStagingNaming.nameMoments(staging)[0]!,
  )!;
  const last: Map<string, { readonly moment: number; readonly second: number }> = new Map();
  const marked: { readonly moment: number; readonly second: number }[] = [];
  for (const { lock, second } of leg.locks) {
    const resolved: IAutoMovieResolvedStatement | undefined = statements.get(
      lock,
    );
    if (resolved !== undefined) mark(resolved.address, second);
  }
  // No statement stands for a rig, so its moments have an address of their own.
  for (const { body, second } of ties)
    mark({ path: [`ties of "${body}"`], passes: [] }, second);
  // No statement has an empty path. Number the cuts independently of the statements
  // and locks in this reading, so every passed touch keeps its own name.
  for (const [index, second] of meets.entries())
    mark({ path: [], passes: [index] }, second);
  const whole: IAutoMovieResolvedStaging = { ...staging, moments, durations };
  const keys: readonly string[] = AutoMovieKinematicsStagingNaming.nameMoments(
    whole,
  );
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

  /** Lay a moment behind all others, tied to the one that the same thing had before. */
  function mark(address: IAutoMovieStagingAddress, second: number): void {
    const key: string = AutoMovieKinematicsStagingNaming.nameAddress(address);
    const before: { readonly moment: number; readonly second: number } = last.get(key) ??
      { moment: 0, second: begin };
    const now = { moment: moments.length, second };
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
      to: now.moment,
      least: seconds,
      most: seconds,
      prefers: null,
      statement: address,
      limit: null,
    });
    last.set(key, now);
    marked.push(now);
  }
}
