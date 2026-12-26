import type { IAutoMovieResolvedStaging } from "@automovie/interface";
import type { AutoMovieKinematicsStepPlaying } from "@automovie/kinematics";

import { preparePlannedHorizon } from "./preparePlannedHorizon";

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
  const { staging, timed, cut, leg, horizon } = props;
  return preparePlannedHorizon({ staging, leg, horizon }).read({ timed, cut });
}
