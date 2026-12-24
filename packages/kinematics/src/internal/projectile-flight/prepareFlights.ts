import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRequest,
  IAutoMovieResult,
  IAutoMovieVector3,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IPairedRelease } from "../human-intercept/IPairedRelease";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import type { IPreparedFlights } from "./IPreparedFlights";
import type { IRelease } from "./IRelease";
import { bindReleases } from "./bindReleases";
import { preparePaths } from "./preparePaths";

/** Prepare once against the complete kinematic clock, before any playback cut. */
export function prepareFlights(
  snapshot: IPerformanceSnapshot,
  reader: Reader,
  request?: Pick<IAutoMovieCompilerRequest, "model" | "environment">,
  fitted?: ReadonlyMap<IHumanAction.Part, IAutoMovieVector3>,
  relays?: readonly IPairedRelease[],
  visit?: IGoalContext["visit"],
  thrown?: readonly IRelease[],
): IAutoMovieResult<IPreparedFlights, IAutoMovieCompilerFinding, null> {
  const releases = bindReleases(
    snapshot.timing.humans ?? [],
    reader,
    fitted,
    snapshot.releaseOnly,
    visit,
  );
  if (releases.success) visit?.(undefined);
  return releases.success
    ? preparePaths(snapshot, reader, request, releases.value.releases, [
        ...releases.value.returns,
        ...relays ?? [],
        ...thrown ?? [],
      ])
    : releases;
}
