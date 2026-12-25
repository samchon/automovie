import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import type { ILocked } from "./ILocked";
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
  const locked: readonly ILocked[] = holdLocks(timed, pieces);
  return locked.length === 0
    ? { success: true, value: pieces }
    : releaseLocks(timed, pieces, locked);
}
