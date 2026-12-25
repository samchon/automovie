import type {
  IAutoMovieResolvedStaging,
  IAutoMovieStagingCycleEnd,
} from "@automovie/interface";
import {
  AutoMovieKinematicsStagingNaming,
  type AutoMovieKinematicsStepPlaying,
} from "@automovie/kinematics";

/**
 * Compute the earliest decision second known purely from `timed.schedule.seconds`
 * (`cut`, `choice`, `run`) and the caller's demand `horizon`, without drafting any
 * motion curves.
 *
 * Also reports whether the leg has any dynamic runtime decision (event instant,
 * conditional lock, or changing tie) that requires inspecting a drafted motion.
 */
export function plannedHorizon(props: {
  readonly staging: IAutoMovieResolvedStaging;
  readonly timed: Pick<AutoMovieKinematicsStepPlaying.ITimed, "staging" | "schedule">;
  readonly cut: number | null;
  readonly leg: Pick<AutoMovieKinematicsStepPlaying.ILeg, "second" | "passed" | "locks" | "ties">;
  readonly horizon?: number;
}): { readonly second: number; readonly hasDynamic: boolean } {
  const { staging, timed, cut, leg, horizon = Infinity } = props;
  const { seconds } = timed.schedule;
  const keys: readonly string[] = AutoMovieKinematicsStagingNaming.nameMoments(staging);
  let second: number = horizon;

  const capAt = (known: number): void => {
    const value: number = seconds[known]!;
    if (Number.isNaN(value)) return;
    const at: number = Math.max(leg.second, value);
    if (at < second) second = at;
  };

  if (cut !== null && !leg.passed.has(keys[cut]!)) capAt(cut);
  for (const { moment } of staging.choices) {
    const named: number | undefined = staging.durations.find(
      ({ to, least, most }) => to === moment && least === 0 && most === 0,
    )?.from;
    if (named !== undefined) capAt(named);
  }
  for (const { address, until } of staging.cycles) {
    const end: IAutoMovieStagingCycleEnd | undefined = AutoMovieKinematicsStagingNaming.cycleAt(
      staging.staging.statements,
      address,
    )?.until;
    if (end?.type === "moment" && end.pass === "finished") capAt(until);
  }

  let hasDynamic: boolean = false;
  if (leg.ties !== undefined && leg.ties.states.size > 0) hasDynamic = true;
  if (!hasDynamic) {
    for (const { statement, from } of staging.statements) {
      if (
        statement.type === "instant" &&
        statement.at?.type === "event" &&
        !leg.passed.has(keys[from]!)
      ) {
        hasDynamic = true;
        break;
      }
    }
  }
  if (!hasDynamic) {
    for (const { statement, from, address } of timed.staging.statements) {
      if (
        statement.type === "lock" &&
        statement.while !== undefined &&
        from !== -1
      ) {
        const lock: string = AutoMovieKinematicsStagingNaming.nameAddress(address);
        const last = leg.locks.filter((one) => one.lock === lock).at(-1);
        if (!last?.stays) {
          hasDynamic = true;
          break;
        }
      }
    }
  }
  return { second, hasDynamic };
}
