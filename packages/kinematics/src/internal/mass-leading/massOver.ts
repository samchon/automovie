import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import type { IMassReader } from "./IMassReader";
import type { IMassState } from "./IMassState";
import { prepareMassReaders } from "./prepareMassReaders";

/**
 * Prepare to read the common mass of some bodies from their movement at any second.
 *
 * @param massOf The readers that one call shares over this movement. Absent, this one keeps its own.
 */
export function massOver(
  timed: Pick<ITimed, "passes" | "staging">,
  pieces: readonly IAutoMovieResolvedPieces[],
  bodies: readonly number[],
  massOf: ReturnType<typeof prepareMassReaders> = prepareMassReaders(
    timed,
    pieces,
  ),
): (
  second: number,
  side: AutoMovieCompilerSide,
) => IAutoMovieStagingResult<IMassState> {
  const read: IMassReader<IMassReader.IMoved> = (massOf.moved ?? massOf)(bodies);
  return (second, side) => {
    const found: ReturnType<typeof read> = read(second, side);
    return found.success ? { success: true, value: found.value.mass } : found;
  };
}
