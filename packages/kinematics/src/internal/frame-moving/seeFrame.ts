import type {
  AutoMovieCompilerSide,
  IAutoMovieQuaternion,
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import type { IMoving } from "./IMoving";
import { frameMotion } from "./frameMotion";
import { relativeMotion } from "./relativeMotion";

/** See the second frame of a statement from its first one at one second of a movement. */
export function seeFrame(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  statement: number,
  second: number,
  side: AutoMovieCompilerSide,
): IAutoMovieStagingResult<ISeen> {
  const [within, frame] = timed.staging.statements[statement]!.frames;
  const moving: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
    timed,
    pieces,
    [within!, frame!],
    second,
    side,
  );
  if (!moving.success) return moving;
  const { place, attitude } = relativeMotion(
    moving.value[0]!,
    moving.value[1]!,
  );
  const vector = ([x, y, z]: Float64Array): IAutoMovieVector3 => ({
    x: x!,
    y: y!,
    z: z!,
  });
  const [x, y, z, w] = attitude.values;
  return {
    success: true,
    value: {
      place: vector(place.values),
      rate: vector(place.rates),
      attitude: { x: x!, y: y!, z: z!, w: w! },
    },
  };
}

/** A frame as it is seen from another one. */
interface ISeen {
  readonly place: IAutoMovieVector3;

  /** Metres per second. */
  readonly rate: IAutoMovieVector3;
  readonly attitude: IAutoMovieQuaternion;
}
