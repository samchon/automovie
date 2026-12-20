import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRequest,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import type { IPreparedFlights } from "./IPreparedFlights";
import { bindReleases } from "./bindReleases";

import { preparePaths } from "./preparePaths";

/** Prepare once against the complete kinematic clock, before any playback cut. */
export function prepareFlights(
  snapshot: IPerformanceSnapshot,
  reader: Reader,
  request?: Pick<IAutoMovieCompilerRequest, "model" | "environment">,
): IAutoMovieResult<IPreparedFlights, IAutoMovieCompilerFinding, null> {
  const releases = bindReleases(snapshot.timing.humans ?? [], reader);
  return releases.success ? preparePaths(snapshot, reader, request, releases.value) : releases;
}
