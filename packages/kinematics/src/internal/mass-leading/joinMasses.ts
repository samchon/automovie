import type {
  IAutoMovieResolvedPose,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IMassState } from "./IMassState";
import { joinActions } from "./joinActions";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Join the masses of some bodies to one that moves as their speeds have it.
 *
 * Contracts freedom columns in original order without intermediate rate buffers.
 * Joints without rates stand still, so their columns are not read.
 *
 * @param masses What the sweep of each body gave.
 * @param speeds How each of them moves, in the same order. What is not stated stands still.
 */
export function joinMasses(
  masses: readonly AutoMovieKinematicsTreeSweep.IMass[],
  speeds: readonly Pick<IAutoMovieResolvedPose.IBody, "velocity" | "rates">[],
): IMassState {
  const own: readonly IMassState[] = masses.map(
    ({ mass, centre, derivative, turning }, index): IMassState => {
      const { velocity, rates } = speeds[index]!;
      const { linear, angular } = velocity ?? { linear: ZERO, angular: ZERO };
      const width: number = derivative.length / 3;
      return {
        mass,
        centre,
        velocity: times(derivative, width, linear, angular, rates),
        turning: times(turning, width, linear, angular, rates),
      };
    },
  );
  return joinActions(own);
}

/** A matrix of three rows times six root speeds plus optional joint rates, in original column order. */
function times(
  matrix: Float64Array,
  width: number,
  linear: IAutoMovieVector3,
  angular: IAutoMovieVector3,
  rates: Float64Array | null,
): IAutoMovieVector3 {
  const end: number = rates === null ? Math.min(6, width) : width;
  const row = (number: number): number => {
    const base: number = number * width;
    let sum: number = 0;
    if (end > 0) sum += matrix[base]! * linear.x;
    if (end > 1) sum += matrix[base + 1]! * linear.y;
    if (end > 2) sum += matrix[base + 2]! * linear.z;
    if (end > 3) sum += matrix[base + 3]! * angular.x;
    if (end > 4) sum += matrix[base + 4]! * angular.y;
    if (end > 5) sum += matrix[base + 5]! * angular.z;
    for (let col: number = 6; col < end; ++col)
      sum += matrix[base + col]! * rates![col - 6]!;
    return sum;
  };
  return { x: row(0), y: row(1), z: row(2) };
}
