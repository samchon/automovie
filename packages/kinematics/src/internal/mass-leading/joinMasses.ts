import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPose,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IMassState } from "./IMassState";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Join the masses of some bodies to one that moves as their speeds have it.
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
      const freedoms: Float64Array = new Float64Array(derivative.length / 3);
      freedoms.set([
        linear.x,
        linear.y,
        linear.z,
        angular.x,
        angular.y,
        angular.z,
      ]);
      if (rates !== null) freedoms.set(rates, 6);
      return {
        mass,
        centre,
        velocity: times(derivative, freedoms),
        turning: times(turning, freedoms),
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

/** A matrix of three rows times one number for each column. */
function times(matrix: Float64Array, rates: Float64Array): IAutoMovieVector3 {
  const row = (number: number): number => rates.reduce(
    (sum, rate, column) => sum + matrix[number * rates.length + column]! * rate,
    0,
  );
  return { x: row(0), y: row(1), z: row(2) };
}
