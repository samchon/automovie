import type { IAutoMovieStagingResult } from "@automovie/interface";
import type { AutoMovieKinematicsBaseChecking } from "@automovie/kinematics";

import type { IMovedFrame } from "./IMovedFrame";
import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";
import { wantedWays } from "./wantedWays";

/**
 * Test the movement as it would be played, over all its time.
 *
 * @param last The last look with the same staging, times and reads, or `null`. What reads
 *   nothing that moved since then keeps its answer.
 * @param moved Frames that are tested against where additions want them. While they are left out,
 *   these additions count as untested.
 * @returns The look with what it was asked of, so that the next one can begin at it.
 */
export function checkMovement(
  timed: ITimed,
  { pieces, masses }: IMovement,
  last: AutoMovieKinematicsBaseChecking.ILast | null,
  moved: readonly IMovedFrame[] = [],
): IAutoMovieStagingResult<AutoMovieKinematicsBaseChecking.ILast> {
  const { passes, staging, reads, schedule, tracks } = timed;
  const ways: IAutoMovieStagingResult<readonly AutoMovieKinematicsBaseChecking.IWanted[]> = wantedWays(timed, pieces);
  if (!ways.success) return ways;
  const wanted: readonly AutoMovieKinematicsBaseChecking.IWanted[] = [...ways.value, ...moved.flatMap((one) => one.wanted)];
  // @todo Hand over the distances of the pairs once a proof of them is called. Until then
  // each pair is untested, and the report names it.
  const checked: IAutoMovieStagingResult<AutoMovieKinematicsBaseChecking.IChecked> = passes.checkBase(staging.staging.id, {
    staging,
    schedule,
    reads,
    pieces,
    masses,
    clearances: [],
    wanted,
    tracks,
    interval: { start: schedule.seconds[0]!, end: schedule.seconds[1]! },
    last,
  });
  if (!checked.success) return checked;
  return { success: true, value: { pieces, masses, wanted, tracks, checked: checked.value } };
}
