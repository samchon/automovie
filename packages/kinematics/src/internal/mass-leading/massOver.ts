import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { readPose } from "../frame-moving/readPose";
import type { ITimed } from "../leg-solving/ITimed";
import type { IMassState } from "./IMassState";
import { massAt } from "./massAt";

/** Prepare to read the common mass of some bodies from their movement at any second. */
export function massOver(
  { passes, staging }: Pick<ITimed, "passes" | "staging">,
  pieces: readonly IAutoMovieResolvedPieces[],
  bodies: readonly number[],
): (
  second: number,
  side: AutoMovieCompilerSide,
) => IAutoMovieStagingResult<IMassState> {
  return (second, side) => {
    const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
      passes,
      staging,
      pieces,
      bodies,
      second,
      side,
    });
    return pose.success ? massAt(passes, staging, pose.value, bodies) : pose;
  };
}
