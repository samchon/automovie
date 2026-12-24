import type { IAutoMovieStagingResult } from "@automovie/interface";
import type { AutoMovieKinematicsBaseChecking } from "@automovie/kinematics";

import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";
import { wantedWays } from "./wantedWays";

/**
 * Test the movement as it would be played, over all its time.
 *
 * @param last The last look with the same staging, times and reads, or `null`. What reads
 *   nothing that moved since then keeps its answer.
 * @returns The look with what it was asked of, so that the next one can begin at it.
 */
export function checkMovement(
  timed: ITimed,
  { pieces, masses }: IMovement,
  last: AutoMovieKinematicsBaseChecking.ILast | null,
): IAutoMovieStagingResult<AutoMovieKinematicsBaseChecking.ILast> {
  const { passes, staging, reads, schedule, tracks } = timed;
  const wanted: IAutoMovieStagingResult<readonly AutoMovieKinematicsBaseChecking.IWanted[]> = wantedWays(timed, pieces);
  if (!wanted.success) return wanted;
  // @todo Hand over the distances of the pairs once a proof of them is called. Until then
  // each pair is untested, and the report names it.
  const checked: IAutoMovieStagingResult<AutoMovieKinematicsBaseChecking.IChecked> = passes.checkBase(staging.staging.id, {
    staging,
    schedule,
    reads,
    pieces,
    masses,
    clearances: [],
    wanted: wanted.value,
    tracks,
    interval: { start: schedule.seconds[0]!, end: schedule.seconds[1]! },
    last,
  });
  if (!checked.success) return checked;
  return { success: true, value: { pieces, masses, wanted: wanted.value, tracks, checked: checked.value } };
}
