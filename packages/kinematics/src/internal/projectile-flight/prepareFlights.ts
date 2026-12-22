import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRequest,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IGoalTrack } from "../human-goals/IGoalTrack";
import type { IPairedRelease } from "../human-intercept/IPairedRelease";
import { pairedReleases } from "../human-intercept/pairedReleases";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import type { FittedReleases } from "./FittedReleases";
import type { IPreparedFlights } from "./IPreparedFlights";
import type { prepareLaunch } from "./prepareLaunch";
import { bindReleases } from "./bindReleases";
import { preparePaths } from "./preparePaths";

/**
 * Prepare once against the complete kinematic clock, before any playback cut.
 *
 * @param arms The arm goals of the actions, which mark the palms of a throw that follows a catch.
 * @param thrown The throws of a juggle.
 * @returns The flights, and the throws that follow a catch in both palms by the event of the release that was caught.
 */
export function prepareFlights(
  snapshot: IPerformanceSnapshot,
  reader: Reader,
  request?: Pick<IAutoMovieCompilerRequest, "model" | "environment">,
  fitted?: FittedReleases,
  arms: readonly IGoalTrack[] = [],
  thrown: readonly Parameters<typeof prepareLaunch>[0][] = [],
): IAutoMovieResult<IPreparedFlights & { readonly relays: ReadonlyMap<string, IPairedRelease> }, IAutoMovieCompilerFinding, null> {
  const humans = snapshot.timing.humans ?? [];
  const bound = bindReleases(humans, reader, fitted, snapshot.releaseOnly);
  if (!bound.success) return bound;
  const { releases, returns } = bound.value;
  const relays = pairedReleases(humans, reader, arms, [...releases.values(), ...returns, ...thrown]);
  if (!relays.success) return relays;
  const flights = preparePaths(snapshot, reader, request, releases, [...returns, ...relays.value.values(), ...thrown]);
  return flights.success ? { success: true, value: { ...flights.value, relays: relays.value } } : flights;
}
