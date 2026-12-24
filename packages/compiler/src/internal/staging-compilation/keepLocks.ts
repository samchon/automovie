import type { IAutoMovieResolvedPieces, IAutoMovieStagingResult } from "@automovie/interface";

import type { ILocked } from "./ILocked";
import type { ITimed } from "./ITimed";
import { holdLocks } from "./holdLocks";
import { releaseLocks } from "./releaseLocks";

/**
 * Let what is locked stand at the value that the movement itself has when the lock begins.
 *
 * It is asked for each new movement, so no value of an older one stays in it. A movement in which
 * the locks stand already keeps its curves there.
 *
 * @param pieces One entry for each body over its whole time, before the roots are carried.
 */
export function keepLocks(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> {
  // @todo Hand over when each predicate of a lock holds, once a leg of the staging decides it.
  const locked: readonly ILocked[] = holdLocks(timed, pieces, new Map());
  return locked.length === 0 ? { success: true, value: pieces } : releaseLocks(timed, pieces, locked);
}
