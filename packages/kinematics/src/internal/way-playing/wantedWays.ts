import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { ITimed } from "../leg-solving/ITimed";
import { followWays } from "./followWays";

/**
 * Tell where each declared way leads its frame in the world, for whoever looks at one movement alone.
 *
 * @param pieces The movement, for the frames that move.
 */
export function wantedWays(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
): IAutoMovieStagingResult<readonly AutoMovieKinematicsBaseChecking.IWanted[]> {
  const led: ReturnType<typeof followWays> = followWays(timed, pieces, null);
  return led.success
    ? { success: true, value: led.value.map(({ wanted }) => wanted) }
    : led;
}
