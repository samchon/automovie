import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { placeStarts } from "../frame-moving/placeStarts";
import { readPose } from "../frame-moving/readPose";
import type { ITimed } from "../leg-solving/ITimed";

/**
 * The state of a body at the second from which it moves by itself, as what led it leaves it there.
 *
 * At its first second it is the declared start. It is `null` when nothing tells its place.
 */
export function poseBegun(
  { passes, staging, schedule: { seconds } }: Pick<ITimed, "passes" | "staging" | "schedule">,
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
  second: number,
): IAutoMovieStagingResult<IAutoMovieResolvedPose.IBody | null> {
  const resolvedBody = staging.bodies[body]!;
  if (resolvedBody.start !== null && second <= seconds[resolvedBody.from]!) {
    const starts: IAutoMovieStagingResult<IAutoMovieResolvedPose> = placeStarts(
      { passes, staging },
    );
    if (!starts.success) return starts;
    const own: IAutoMovieResolvedPose.IBody | undefined = starts.value.bodies.find(
      (one) => one.body === body,
    );
    if (own !== undefined) return { success: true, value: own };
  }
  const read: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
    passes,
    staging,
    pieces,
    bodies: [body],
    second,
    side: "left",
  });
  if (!read.success) return read;
  return {
    success: true,
    value: read.value.bodies.find((one) => one.body === body) ?? null,
  };
}
