import type {
  IAutoMovieResolvedStaging,
  IAutoMovieStagingCycleEnd,
} from "@automovie/interface";
import {
  AutoMovieKinematicsStagingNaming,
  type AutoMovieKinematicsStepPlaying,
} from "@automovie/kinematics";

/**
 * Prepare leg-invariant horizon data once per leg so repeated per-step
 * `plannedHorizon` queries do not re-name moments or rescan choices, cycles,
 * static event statements, and stayed lock history on every step.
 */
export function preparePlannedHorizon(props: {
  readonly staging: IAutoMovieResolvedStaging;
  readonly leg: Pick<AutoMovieKinematicsStepPlaying.ILeg, "second" | "passed" | "locks" | "ties">;
  readonly keys?: readonly string[];
  readonly horizon?: number;
}): {
  readonly read: (at: {
    readonly timed: Pick<AutoMovieKinematicsStepPlaying.ITimed, "staging" | "schedule">;
    readonly cut: number | null;
  }) => { readonly second: number; readonly hasDynamic: boolean };
} {
  const { staging, leg, horizon = Infinity } = props;
  const keys: readonly string[] =
    props.keys ?? AutoMovieKinematicsStagingNaming.nameMoments(staging);

  const staticMoments: number[] = [];
  for (const { moment } of staging.choices) {
    const named: number | undefined = staging.durations.find(
      ({ to, least, most }) => to === moment && least === 0 && most === 0,
    )?.from;
    if (named !== undefined) staticMoments.push(named);
  }
  for (const { address, until } of staging.cycles) {
    const end: IAutoMovieStagingCycleEnd | undefined =
      AutoMovieKinematicsStagingNaming.cycleAt(
        staging.staging.statements,
        address,
      )?.until;
    if (end?.type === "moment" && end.pass === "finished")
      staticMoments.push(until);
  }

  let hasStaticDynamic: boolean =
    leg.ties !== undefined && leg.ties.states.size > 0;
  if (!hasStaticDynamic) {
    for (const { statement, from } of staging.statements) {
      if (
        statement.type === "instant" &&
        statement.at?.type === "event" &&
        !leg.passed.has(keys[from]!)
      ) {
        hasStaticDynamic = true;
        break;
      }
    }
  }

  const stayedLocks: Set<string> = new Set();
  if (!hasStaticDynamic && leg.locks.length > 0) {
    const latest: Map<string, boolean> = new Map();
    for (const entry of leg.locks) latest.set(entry.lock, entry.stays);
    for (const [lock, stays] of latest) if (stays) stayedLocks.add(lock);
  }

  let hasConditionalLock: boolean = false;
  if (!hasStaticDynamic) {
    for (const { statement } of staging.statements) {
      if (statement.type === "lock" && statement.while !== undefined) {
        hasConditionalLock = true;
        break;
      }
    }
  }

  return {
    read({ timed, cut }): { readonly second: number; readonly hasDynamic: boolean } {
      const { seconds } = timed.schedule;
      let second: number = horizon;

      const capAt = (known: number): void => {
        const value: number = seconds[known]!;
        if (Number.isNaN(value)) return;
        const at: number = Math.max(leg.second, value);
        if (at < second) second = at;
      };

      if (cut !== null && !leg.passed.has(keys[cut]!)) capAt(cut);
      for (let i: number = 0; i < staticMoments.length; ++i)
        capAt(staticMoments[i]!);

      let hasDynamic: boolean = hasStaticDynamic;
      if (!hasDynamic && hasConditionalLock) {
        for (const { statement, from, address } of timed.staging.statements) {
          if (
            statement.type === "lock" &&
            statement.while !== undefined &&
            from !== -1
          ) {
            const lock: string =
              AutoMovieKinematicsStagingNaming.nameAddress(address);
            if (!stayedLocks.has(lock)) {
              hasDynamic = true;
              break;
            }
          }
        }
      }
      return { second, hasDynamic };
    },
  };
}
