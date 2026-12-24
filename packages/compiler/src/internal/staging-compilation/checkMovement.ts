import type { IAutoMovieStagingResult } from "@automovie/interface";
import type { AutoMovieKinematicsBaseChecking } from "@automovie/kinematics";

import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";
import { wantedWays } from "./wantedWays";

/** Test the movement as it would be played, over all its time. */
export function checkMovement(
  timed: ITimed,
  { pieces, masses }: IMovement,
): IAutoMovieStagingResult<AutoMovieKinematicsBaseChecking.IChecked> {
  const { passes, staging, reads, schedule } = timed;
  const wanted: IAutoMovieStagingResult<readonly AutoMovieKinematicsBaseChecking.IWanted[]> = wantedWays(timed, pieces);
  if (!wanted.success) return wanted;
  // @todo Hand over the distances of the pairs once a proof of them is called. Until then
  // each pair is untested, and the report names it.
  return passes.checkBase(staging.staging.id, {
    staging,
    schedule,
    reads,
    pieces,
    masses,
    clearances: [],
    wanted: wanted.value,
    interval: { start: schedule.seconds[0]!, end: schedule.seconds[1]! },
    changed: null,
  });
}
