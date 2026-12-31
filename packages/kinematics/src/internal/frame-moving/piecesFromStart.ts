import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { standCurve } from "../curve-writing/standCurve";
import { findPieces } from "../pose-joining/findPieces";
import { startsAt } from "./startsAt";

/**
 * Give the movement in which a frame that stays from a second is read.
 *
 * The bodies that begin at that second stand as they are stated to start, and all others move as they do.
 *
 * @param seconds The second of each moment.
 */
export function piecesFromStart(
  staging: IAutoMovieResolvedStaging,
  seconds: Float64Array,
  pieces: readonly IAutoMovieResolvedPieces[],
  second: number,
): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> {
  const starts: IAutoMovieStagingResult<readonly IAutoMovieResolvedPose.IBody[]> = startsAt(
    {
      passes: {
        sweepTree: AutoMovieKinematicsTreeSweep.sweep,
        placeFrames: AutoMovieKinematicsFrameReading.place,
      },
      staging,
    },
    seconds,
    second,
  );
  if (!starts.success) return starts;
  if (starts.value.length === 0) return { success: true, value: pieces };
  const prepared = starts.value.length > 1 ? findPieces.prepare(pieces) : undefined;
  const stands: ReadonlySet<number> = new Set(
    starts.value.map(({ body }) => body),
  );
  const interval: IAutoMovieMotionInterval = { start: second, end: second };
  return {
    success: true,
    value: [
      ...pieces.filter(({ body }) => !stands.has(body)),
      ...starts.value.map((
        { body, root: { position, rotation }, values },
      ): IAutoMovieResolvedPieces => ({
        ...(prepared ? prepared.at(body, second, "right") : findPieces(pieces, body, second, "right")),
        body,
        interval,
        holder: -1,
        place: standCurve("place", [position.x, position.y, position.z], interval),
        attitude: standCurve("attitude", [rotation.x, rotation.y, rotation.z, rotation.w], interval),
        coordinates: Array.from(values, () => null),
        still: values,
      })),
    ],
  };
}
