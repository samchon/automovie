import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRequest,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IPairedRelease } from "../human-intercept/IPairedRelease";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import type { IPreparedFlights } from "./IPreparedFlights";
import { bindReleases } from "./bindReleases";

import { preparePaths } from "./preparePaths";

/** Prepare once against the complete kinematic clock, before any playback cut. */
export function prepareFlights(
  snapshot: IPerformanceSnapshot,
  reader: Reader,
  request?: Pick<IAutoMovieCompilerRequest, "model" | "environment">,
  fitted?: ReadonlyMap<IHumanAction.Part, IAutoMovieVector3>,
  relays?: readonly IPairedRelease[],
): IAutoMovieResult<IPreparedFlights, IAutoMovieCompilerFinding, null> {
  const releases = bindReleases(snapshot.timing.humans ?? [], reader, fitted, snapshot.releaseOnly);
  return releases.success ? preparePaths(snapshot, reader, request, releases.value.releases,
    [...releases.value.returns, ...relays ?? []]) : releases;
}
