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
 * Where the way rests its direction is that in which it leaves, or in which it has come. Beside a
 * rest the speed is the distance `d` from it times `b + t d / 2`, with `b` and `t` the second and
 * the third derivative there, so the direction has a rate there as well.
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
  const { cubicAcceleration, cubicRate } = AutoMovieGeometryCubicPieceOperations;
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
  const rests: IHeading["rests"] = V.length(speed) > RESTING * size
    ? 0
    : V.length(bend) * length > RESTING * size
      ? 1
      : 2;
  const sign: number = backward(way.times[piece]! + length / 2) ? -1 : 1;
  const leaving: number = rests === 1 && side === "left" ? -sign : sign;
  // The vector along which it goes, and the change of that vector.
  const [goes, turns]: readonly [IAutoMovieVector3, IAutoMovieVector3] = rests === 0
    ? [speed, bend]
    : rests === 1
      ? [bend, V.scale(third, 1 / 2)]
      : [third, V.create()];
  const ahead: IAutoMovieVector3 = V.scale(V.normalize(goes), leaving);
  const turned: IAutoMovieVector3 = V.scale(turns, leaving);
  const whole: number = V.length(goes);
  return {
    ahead,
    change: whole === 0
      ? V.create()
      : V.scale(
          V.subtract(turned, V.scale(ahead, V.dot(ahead, turned))),
          1 / whole,
        ),
    rests,
  };
}

/** Share of the greatest speed of a piece below which the way rests. */
const RESTING = 1e-9;
