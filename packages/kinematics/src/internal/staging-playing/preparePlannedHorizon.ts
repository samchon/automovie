import type {
  IAutoMovieResolvedStaging,
  IAutoMovieStagingCycleEnd,
} from "@automovie/interface";

import { AutoMovieKinematicsStagingNaming } from "../../services/AutoMovieKinematicsStagingNaming";
import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import type { planLegOperations } from "./planLegOperations";

/**
 * Prepare what tells the earliest second of a leg at which the plan alone decides something,
 * so that no step names the moments again or looks through the choices, cycles, events and locks.
 *
 * Its reader also tells whether something in the leg is known only from a drafted motion.
 */
export function preparePlannedHorizon(props: {
  readonly staging: IAutoMovieResolvedStaging;
  readonly leg: Pick<AutoMovieKinematicsStepPlaying.ILeg, "second" | "passed" | "locks" | "ties">;
  readonly keys?: readonly string[];
  readonly horizon?: number;
  readonly plan?: ReturnType<typeof planLegOperations>;
}): {
  readonly read: (at: {
    readonly timed: Pick<AutoMovieKinematicsStepPlaying.ITimed, "staging" | "schedule">;
    readonly cut: number | null;
  }) => { readonly second: number; readonly hasDynamic: boolean };
} {
  const { staging, leg, horizon = Infinity } = props;
  const { choices, cycles, durations, statements, moments } = staging;
  const keys: readonly string[] =
    props.keys ??
    AutoMovieKinematicsStagingNaming.nameMoments({ moments, durations });

  const staticMoments: number[] = [];
  if (choices.length > 0) {
    const zeroFrom = props.plan?.choices ?? new Map<number, number>();
    if (!props.plan) for (let i: number = 0; i < durations.length; ++i) {
      const { from, to, least, most } = durations[i]!;
      if (least === 0 && most === 0 && !zeroFrom.has(to))
        zeroFrom.set(to, from);
    }
    for (let i: number = 0; i < choices.length; ++i) {
      const named: number | undefined = zeroFrom.get(choices[i]!.moment);
      if (named !== undefined) staticMoments.push(named);
    }
  }
  for (const { address, until } of cycles) {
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
  if (!hasStaticDynamic && props.plan) {
    hasStaticDynamic = props.plan.events.some(({ from }) => !leg.passed.has(keys[from]!));
  } else if (!hasStaticDynamic) {
    for (const { statement, from } of statements) {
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

  let hasConditionalLock: boolean = !!props.plan?.locks.length;
  if (!hasStaticDynamic && !props.plan) {
    for (const { statement } of statements) {
      if (statement.type === "lock" && statement.while !== undefined) {
        hasConditionalLock = true;
        break;
      }
    }
  }

  return {
    read(
      { timed, cut },
    ): { readonly second: number; readonly hasDynamic: boolean } {
      const { seconds } = timed.schedule;
      let second: number = horizon;

      const capAt = (known: number): void => {
        const value: number = seconds[known]!;
        // It waits for something that has not come.
        if (value === Infinity) return;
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
