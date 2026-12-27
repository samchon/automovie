import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { nearestRotation } from "../rotation/nearestRotation";
import { turningSpeedOfFit } from "./turningSpeedOfFit";

/** Nearest rotation and its rate for a sheet or volume at one instant. */
export function fitLooseSurface(
  places: Float64Array,
  original: Float64Array,
): IFit | null {
  const rest: Float64Array = lessMean(original);
  const moved: Float64Array = products(lessMean(places), rest);
  const size: number = moved.reduce(
    (most: number, one: number): number => Math.max(most, Math.abs(one)),
    0,
  );
  if (size === 0) return null;
  const scaled: Float64Array = moved.map((one: number): number => one / size);
  const rotation: IAutoMovieQuaternion | null = nearestRotation(scaled, APART);
  if (!rotation) return null;
  let read: ReturnType<typeof turningSpeedOfFit> | undefined;
  const spin = (rate: Float64Array): IAutoMovieVector3 =>
    (read ??= turningSpeedOfFit(rotation, scaled))(rate);
  return {
    rotation,
    speed: (speeds: Float64Array): IAutoMovieVector3 =>
      spin(products(lessMean(speeds), rest).map((one: number): number => one / size)),
    point(index: number): (axis: number) => IAutoMovieVector3 {
      // Unit speed contributes just one row. Centre its weights in point
      // order, since subtracting a second mean rounds the row differently.
      const count: number = rest.length / 3;
      const weight: number = 1 / count;
      const row: [number, number, number] = [0, 0, 0];
      for (let j: number = 0; j < count; ++j) {
        const share: number = (index === j ? 1 : 0) - weight;
        for (let k: number = 0; k < 3; ++k) row[k]! += share * rest[3 * j + k]!;
      }
      for (let k: number = 0; k < 3; ++k) row[k]! /= size;
      const rate: Float64Array = new Float64Array(9);
      return (axis: number): IAutoMovieVector3 => {
        rate.set(row, 3 * axis);
        const value: IAutoMovieVector3 = spin(rate);
        rate.fill(0, 3 * axis, 3 * axis + 3);
        return value;
      };
    },
  };
}

interface IFit {
  readonly rotation: IAutoMovieQuaternion;
  readonly speed: (speeds: Float64Array) => IAutoMovieVector3;
  readonly point: (index: number) => (axis: number) => IAutoMovieVector3;
}

/** Below this share of the greatest singular value two turns of the matter are as near as each other. */
const APART: number = 1e-9;

function lessMean(points: Float64Array): Float64Array {
  const weight: number = 1 / (points.length / 3);
  const mean: [number, number, number] = [0, 0, 0];
  for (let i: number = 0; i < points.length; i += 3)
    for (let k: number = 0; k < 3; ++k) mean[k]! += weight * points[i + k]!;
  return points.map((one: number, at: number): number => one - mean[at % 3]!);
}

/** The sum of the outer products in point order, by rows. */
function products(left: Float64Array, right: Float64Array): Float64Array {
  const sums: Float64Array = new Float64Array(9);
  for (let first: number = 0; first < left.length; first += 3)
    for (let row: number = 0; row < 3; ++row)
      for (let column: number = 0; column < 3; ++column)
        sums[3 * row + column]! += left[first + row]! * right[first + column]!;
  return sums;
}
