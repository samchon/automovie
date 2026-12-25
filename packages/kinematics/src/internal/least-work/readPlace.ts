import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieQuaternion,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ICurveKnot } from "./ICurveKnot";
import type { IPlaceState } from "./IPlaceState";
import { readKnot } from "./readKnot";

const NOTHING: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Read a place and an attitude from their curves, or say why there is none.
 *
 * What has no curve stays at the origin or unturned.
 */
export function readPlace(
  place: IAutoMovieStagedCurve | null,
  attitude: IAutoMovieStagedCurve | null,
  second: number,
  side: AutoMovieCompilerSide,
): IPlaceState | string {
  const vector = ([x, y, z]: readonly number[]): IAutoMovieVector3 => ({
    x: x!,
    y: y!,
    z: z!,
  });
  const four = (numbers: readonly number[]): IAutoMovieQuaternion => ({
    ...vector(numbers),
    w: numbers[3]!,
  });
  const there: ICurveKnot | null = place === null
    ? null
    : readKnot(place, second, side);
  const [position, linear]: readonly [IAutoMovieVector3, IAutoMovieVector3] = there === null
    ? [NOTHING, NOTHING]
    : [vector(there.value), vector(there.rate)];
  if (attitude === null)
    return { at: { position, rotation: AutoMovieGeometryQuaternion.identity() }, velocity: { linear, angular: NOTHING } };

  const { value, rate }: ICurveKnot = readKnot(attitude, second, side);
  const length: number = Math.sqrt(
    value.reduce((sum: number, one: number): number => sum + one * one, 0),
  );
  if (length === 0) return "The curve of its attitude passes 0.";
  const rotation: IAutoMovieQuaternion = four(
    value.map((one: number): number => one / length),
  );
  // The part of the rate along the four numbers changes their length alone and turns nothing.
  const change: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
    four(rate.map((one: number): number => one / length)),
    AutoMovieGeometryQuaternion.inverse(rotation),
  );
  return {
    at: { position, rotation },
    velocity: {
      linear,
      angular: AutoMovieGeometryVector3.scale(
        change,
        2 * AutoMovieGeometryMath.degrees(1),
      ),
    },
  };
}
