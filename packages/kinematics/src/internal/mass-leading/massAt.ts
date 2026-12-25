import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IPasses } from "../leg-solving/IPasses";
import type { IMassState } from "./IMassState";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Tell where the common mass of some bodies is and how it moves.
 *
 * A pose without rates stands still. It refuses a body whose rig does not state all masses.
 *
 * @param bodies Numbers of bodies that the pose has.
 */
export function massAt(
  passes: Pick<IPasses, "sweepTree">,
  staging: IAutoMovieResolvedStaging,
  pose: IAutoMovieResolvedPose,
  bodies: Iterable<number>,
): IAutoMovieStagingResult<IMassState> {
  const own: IMassState[] = [];
  for (const body of bodies) {
    const one: IAutoMovieResolvedPose.IBody = pose.bodies.find(
      (other) => other.body === body,
    )!;
    const swept: IAutoMovieStagingResult<AutoMovieKinematicsTreeSweep.ISweep> = passes.sweepTree(
      {
        rig: staging.bodies[body]!.rig,
        pose: one,
        want: { mass: true },
      },
    );
    if (!swept.success) return swept;
    const { mass, centre, derivative, turning }: AutoMovieKinematicsTreeSweep.IMass = swept.value.mass!;
    const { linear, angular } = one.velocity ?? { linear: ZERO, angular: ZERO };
    const rates: readonly number[] = [
      linear.x,
      linear.y,
      linear.z,
      angular.x,
      angular.y,
      angular.z,
      ...(one.rates ?? new Float64Array(one.values.length)),
    ];
    own.push({
      mass,
      centre,
      velocity: times(derivative, rates),
      turning: times(turning, rates),
    });
  }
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
    success: true,
    value: {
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
    },
  };
}

/** A matrix of three rows times one number for each column. */
function times(
  matrix: Float64Array,
  rates: readonly number[],
): IAutoMovieVector3 {
  const row = (number: number): number => rates.reduce(
    (sum, rate, column) => sum + matrix[number * rates.length + column]! * rate,
    0,
  );
  return { x: row(0), y: row(1), z: row(2) };
}
