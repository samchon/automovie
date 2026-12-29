import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPose,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { FINITE_MASS_BUFFERS } from "../tree-sweep/finiteMassBuffers";
import type { IMassState } from "./IMassState";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Join the masses of some bodies to one that moves as their speeds have it.
 *
 * Contracts freedom columns in original order without intermediate rate buffers,
 * skipping zero joint columns (`>= 6`) when `rates === null` on buffers certified
 * finite during production (preserving IEEE-754 `Infinity * 0 -> NaN` otherwise).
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
  const mass: number = own.reduce((sum, one) => sum + one.mass, 0);
  const mean = (name: "centre" | "velocity"): IAutoMovieVector3 =>
    AutoMovieGeometryVector3.scale(
      own.reduce(
        (sum, one) =>
          AutoMovieGeometryVector3.addScaled(sum, one[name], one.mass),
        ZERO,
      ),
      mass > 0 ? 1 / mass : 0,
    );
  const centre: IAutoMovieVector3 = mean("centre");
  const velocity: IAutoMovieVector3 = mean("velocity");
  return {
    mass,
    centre,
    velocity,
    turning: own.reduce(
      (sum, one) =>
        AutoMovieGeometryVector3.add(
          AutoMovieGeometryVector3.add(sum, one.turning),
          AutoMovieGeometryVector3.scale(
            AutoMovieGeometryVector3.cross(
              AutoMovieGeometryVector3.subtract(one.centre, centre),
              AutoMovieGeometryVector3.subtract(one.velocity, velocity),
            ),
            one.mass,
          ),
        ),
      ZERO,
    ),
  };
}

/** A matrix of three rows times six root speeds plus optional joint rates, in original column order. */
function times(
  matrix: Float64Array,
  width: number,
  linear: IAutoMovieVector3,
  angular: IAutoMovieVector3,
  rates: Float64Array | null,
): IAutoMovieVector3 {
  const skipZeroTail: boolean = rates === null && FINITE_MASS_BUFFERS.has(matrix);
  const end: number = skipZeroTail ? Math.min(6, width) : width;
  const row = (number: number): number => {
    const base: number = number * width;
    let sum: number = 0;
    if (end > 0) sum += matrix[base]! * linear.x;
    if (end > 1) sum += matrix[base + 1]! * linear.y;
    if (end > 2) sum += matrix[base + 2]! * linear.z;
    if (end > 3) sum += matrix[base + 3]! * angular.x;
    if (end > 4) sum += matrix[base + 4]! * angular.y;
    if (end > 5) sum += matrix[base + 5]! * angular.z;
    for (let col: number = 6; col < end; ++col) {
      sum += matrix[base + col]! * (rates === null ? 0 : rates[col - 6]!);
    }
    return sum;
  };
  return { x: row(0), y: row(1), z: row(2) };
}
