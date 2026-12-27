import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedCurve,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IMassPoint } from "./IMassPoint";
import type { IMassWorld } from "./IMassWorld";

/** Read the way that the bodies' own movement gives a mass, in level axes, with its acceleration. */
export function readMassBase(
  base: IAutoMovieStagedCurve,
  { enter }: IMassWorld["frame"],
  second: number,
  side: AutoMovieCompilerSide,
): IMassPoint & { readonly change: Vector } {
  const { times, width, coefficients, repeats } = base;
  const [place, rate]: readonly [Float64Array, Float64Array] = [
    new Float64Array(3),
    new Float64Array(3),
  ];
  Cubic.readStagedCurve(base, second, side, place, rate);
  const spot = Cubic.locateCurvePiece(times, second, side, repeats?.count ?? 1);
  const bend = (axis: number): number => (spot.outside
    ? 0
    : Cubic.cubicAcceleration(
        coefficients,
        4 * (width * spot.piece + axis),
        spot.seconds,
      ));
  return {
    place: enter({ x: place[0]!, y: place[1]!, z: place[2]! }),
    rate: enter({ x: rate[0]!, y: rate[1]!, z: rate[2]! }),
    change: enter({ x: bend(0), y: bend(1), z: bend(2) }),
  };
}
