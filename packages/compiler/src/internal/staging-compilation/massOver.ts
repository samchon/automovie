import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IMassState } from "./IMassState";
import type { ITimed } from "./ITimed";
import { massAt } from "./massAt";
import { readPose } from "./readPose";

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
