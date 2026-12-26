import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { readPose } from "../frame-moving/readPose";
import type { ITimed } from "../leg-solving/ITimed";
import { prepareLack } from "./prepareLack";

/**
 * Prepare to tell how far a contact is from being met, if it came at any second.
 *
 * @param pieces The movement of the bodies before anybody goes there.
 * @param statement Number of the goal or the relation.
 */
export function measureGap(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  statement: number,
): GapAt {
  const { passes, staging } = timed;
  const lackOn: ReturnType<typeof prepareLack> = prepareLack(timed, pieces, statement);
  return (second, side, unit) => {
    const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
      passes,
      staging,
      pieces,
      bodies: staging.bodies.keys(),
      second,
      side,
    });
    if (!pose.success) return pose;
    const lack: ReturnType<typeof lackOn> = lackOn(pose.value, second, side);
    return lack.success ? { success: true, value: lack.value[unit] } : lack;
  };
}

type Lack = Extract<ReturnType<ReturnType<typeof prepareLack>>, { readonly success: true }>["value"];

/** Tells what a contact lacks at a second in one unit, or `null` when it asks for nothing in that unit. */
type GapAt = (
  second: number,
  side: AutoMovieCompilerSide,
  unit: keyof Lack,
) => IAutoMovieStagingResult<Lack[keyof Lack]>;
