import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRequest,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IPairedRelease } from "../human-intercept/IPairedRelease";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import type { FittedReleases } from "./FittedReleases";
import type { IPreparedFlights } from "./IPreparedFlights";
import type { prepareLaunch } from "./prepareLaunch";
import { bindReleases } from "./bindReleases";
import { preparePaths } from "./preparePaths";

/** Prepare once against the complete kinematic clock, before any playback cut. */
export function prepareFlights(
  snapshot: IPerformanceSnapshot,
  reader: Reader,
  request?: Pick<IAutoMovieCompilerRequest, "model" | "environment">,
  fitted?: FittedReleases,
  relays?: readonly IPairedRelease[],
  thrown?: readonly Parameters<typeof prepareLaunch>[0][],
): IAutoMovieResult<IPreparedFlights, IAutoMovieCompilerFinding, null> {
  const releases = bindReleases(snapshot.timing.humans ?? [], reader, fitted, snapshot.releaseOnly);
  return releases.success ? preparePaths(snapshot, reader, request, releases.value.releases,
    [...releases.value.returns, ...relays ?? [], ...thrown ?? []]) : releases;
}
