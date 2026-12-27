import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieQuaternion,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFrameAxes } from "./IFrameAxes";

/** Share of the greatest speed of a piece below which a way rests. */
const RESTING: number = 1e-9;

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/**
 * Read the forward and the up direction of a way in the axes of the frame that follows it.
 *
 * An attitude along a way keeps both fixed in the frame, so they are read once, at the knot at
 * which the way is most level and its up direction surest. A frame that travels backward for a
 * part of the way keeps the forward direction in which it first moves.
 *
 * @param least Share of the direction that has to be level.
 * @returns `null` when the way never moves or runs along its up direction all the time.
 */
export function findFrameAxes(
  place: IAutoMovieStagedCurve,
  attitude: IAutoMovieStagedCurve,
  least: number,
): IFrameAxes | null {
  const V = AutoMovieGeometryVector3;
  const { cubicRate, readStagedCurve } = AutoMovieGeometryCubicPieceOperations;
  let first: IAutoMovieVector3 | null = null;
  let best: IFrameAxes | null = null;
  let most: number = least;
  for (let piece: number = 0; piece < place.times.length - 1; ++piece) {
    const length: number = place.times[piece + 1]! - place.times[piece]!;
    const speed = (at: number): IAutoMovieVector3 => {
      const [x, y, z]: readonly number[] = [0, 1, 2].map((c) =>
        cubicRate(place.coefficients, 4 * (3 * piece + c), at),
      );
      return { x: x!, y: y!, z: z! };
    };
    const greatest: number = Math.max(
      ...[0, length / 2, length].map((at) => V.length(speed(at))),
    );
    for (
      const [at, side] of
      [
        [0, "right"],
        [length / 2, "right"],
        [length, "left"],
      ] as const satisfies readonly (readonly [number, AutoMovieCompilerSide])[]
    ) {
      const going: IAutoMovieVector3 = speed(at);
      const size: number = V.length(going);
      if (size <= RESTING * greatest) continue;
      const ahead: IAutoMovieVector3 = V.scale(going, 1 / size);
      const [x, y, z, w]: Float64Array = readFrame(
        at === length ? place.times[piece + 1]! : place.times[piece]! + at,
        side,
      );
      const back: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.inverse({
        x: x!,
        y: y!,
        z: z!,
        w: w!,
      });
      const forward: IAutoMovieVector3 = V.normalize(
        AutoMovieGeometryQuaternion.rotateVector(back, ahead),
      );
      first ??= forward;
      const level: number = Math.sqrt(ahead.x * ahead.x + ahead.z * ahead.z);
      if (level <= most) continue;
      most = level;
      best = {
        forward: V.dot(forward, first) < 0 ? V.scale(forward, -1) : forward,
        up: V.normalize(AutoMovieGeometryQuaternion.rotateVector(back, V.subtract(UP, V.scale(ahead, ahead.y)))),
      };
    }
  }
  return best;

  function readFrame(at: number, side: AutoMovieCompilerSide): Float64Array {
    const values: Float64Array = new Float64Array(4);
    readStagedCurve(attitude, at, side, values, null, 0);
    const length: number = Math.sqrt(
      values.reduce((sum, value) => sum + value * value, 0),
    );
    return values.map((value) => value / length);
  }
}
