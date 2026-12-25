import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFollower } from "./IFollower";
import type { IHeading } from "./IHeading";

/**
 * Find where a frame on a way goes at one place of a piece.
 *
 * Where the way rests its direction is that in which it leaves, or in which it has come.
 *
 * @param seconds Parameter since the begin of the piece.
 */
export function headOn(
  way: IAutoMovieStagedCurve,
  piece: number,
  seconds: number,
  side: AutoMovieCompilerSide,
  backward: IFollower["backward"],
): IHeading {
  const V = AutoMovieGeometryVector3;
  const { cubicAcceleration, cubicRate, cubicValue } = AutoMovieGeometryCubicPieceOperations;
  const length: number = way.times[piece + 1]! - way.times[piece]!;
  const read = (one: (offset: number) => number): IAutoMovieVector3 => {
    const [x, y, z]: readonly number[] = [0, 1, 2].map((c) =>
      one(4 * (3 * piece + c)),
    );
    return { x: x!, y: y!, z: z! };
  };
  const speed: IAutoMovieVector3 = read((offset) =>
    cubicRate(way.coefficients, offset, seconds),
  );
  const bend: IAutoMovieVector3 = read((offset) =>
    cubicAcceleration(way.coefficients, offset, seconds),
  );
  const third: IAutoMovieVector3 = read(
    (offset) => 6 * way.coefficients[offset + 3]!,
  );
  const size: number = V.length(speed) +
    V.length(bend) * length +
    V.length(third) * length * length;
  const rests: boolean = V.length(speed) <= RESTING * size;
  const leaving: IAutoMovieVector3 = V.length(bend) * length > RESTING * size
    ? V.scale(bend, side === "right" ? 1 : -1)
    : third;
  const sign: number = backward(way.times[piece]! + length / 2) ? -1 : 1;
  const ahead: IAutoMovieVector3 = V.scale(
    V.normalize(rests ? leaving : speed),
    sign,
  );
  const turned: IAutoMovieVector3 = V.scale(bend, sign);
  return {
    place: read((offset) => cubicValue(way.coefficients, offset, seconds)),
    speed,
    bend,
    ahead,
    change: rests
      ? null
      : V.scale(
          V.subtract(turned, V.scale(ahead, V.dot(ahead, turned))),
          1 / V.length(speed),
        ),
  };
}

/** Share of the greatest speed of a piece below which the way rests. */
const RESTING = 1e-9;
