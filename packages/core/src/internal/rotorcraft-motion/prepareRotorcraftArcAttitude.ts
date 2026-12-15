import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreMath } from "../../math/algebra/AutoMovieCoreMath";
import { AutoMovieCoreVector3 as V } from "../../math/algebra/AutoMovieCoreVector3";
import type { IRotorcraftArcAttitude } from "./IRotorcraftArcAttitude";
import type { IRotorcraftArcAxis } from "./IRotorcraftArcAxis";
import type { IRotorcraftArcBounds } from "./IRotorcraftArcBounds";
import type { IRotorcraftPreparedArcAttitude } from "./IRotorcraftPreparedArcAttitude";
import type { IRotorcraftPreparedArcAxis } from "./IRotorcraftPreparedArcAxis";
import { prepareRotorcraftUnitAxis } from "./prepareRotorcraftUnitAxis";

/**
 * Recover attitude and torque from affine gravity-compensated acceleration.
 *
 * Uses the flat-output body axes of Mellinger and Kumar (2011), section III,
 * with the authored heading as the horizontal projection of body +Z.
 * Drake's quadrotor plant at a09e193, DoCalcTimeDerivatives, gives the rigid
 * body equation inverted here for moment.
 */
export function prepareRotorcraftArcAttitude(
  lift: IAutoMovieVector3,
  jerk: IAutoMovieVector3,
  heading: number,
): IRotorcraftPreparedArcAttitude {
  const forward: IAutoMovieVector3 = V.fromHeading(heading);
  const left: IAutoMovieVector3 = V.create(forward.z, 0, -forward.x);
  const up: IRotorcraftPreparedArcAxis = prepareRotorcraftUnitAxis(lift, jerk);
  const nose: IRotorcraftPreparedArcAxis = prepareRotorcraftUnitAxis(
    V.cross(left, lift),
    V.cross(left, jerk),
  );
  return {
    at: (t: number): IRotorcraftArcAttitude => {
      const y: IRotorcraftArcAxis = up.at(t);
      const z: IRotorcraftArcAxis = nose.at(t);
      const x: IAutoMovieVector3 = V.cross(y.value, z.value);
      const spin: number = V.dot(z.rate, x);
      const rate: IAutoMovieVector3 = V.addScaled(
        V.cross(y.value, y.rate),
        y.value,
        spin,
      );
      return {
        rotation: (): IAutoMovieQuaternion =>
          AutoMovieCoreMath.quaternionFromBasis(x, y.value, z.value),
        rate,
        moment: (inertia: IAutoMovieVector3): IAutoMovieVector3 => {
          const xRate: IAutoMovieVector3 = V.add(
            V.cross(y.rate, z.value),
            V.cross(y.value, z.rate),
          );
          const spinRate: number =
            V.dot(z.acceleration, x) + V.dot(z.rate, xRate);
          const acceleration: IAutoMovieVector3 = V.addScaled(
            V.addScaled(V.cross(y.value, y.acceleration), y.rate, spin),
            y.value,
            spinRate,
          );
          const body = (world: IAutoMovieVector3): IAutoMovieVector3 =>
            V.create(
              V.dot(x, world),
              V.dot(y.value, world),
              V.dot(z.value, world),
            );
          const omega: IAutoMovieVector3 = body(rate);
          const alpha: IAutoMovieVector3 = body(acceleration);
          return V.add(
            V.create(
              inertia.x * alpha.x,
              inertia.y * alpha.y,
              inertia.z * alpha.z,
            ),
            V.cross(
              omega,
              V.create(
                inertia.x * omega.x,
                inertia.y * omega.y,
                inertia.z * omega.z,
              ),
            ),
          );
        },
      };
    },
    momentSlope: (from: number, to: number, maxInertia: number): number => {
      const y: IRotorcraftArcBounds = up.bounds(from, to);
      const z: IRotorcraftArcBounds = nose.bounds(from, to);
      const x: IRotorcraftArcBounds = {
        rate: y.rate + z.rate,
        acceleration: y.acceleration + 2 * y.rate * z.rate + z.acceleration,
        jerk:
          y.jerk +
          3 * (y.acceleration * z.rate + y.rate * z.acceleration) +
          z.jerk,
      };
      const omega: number = (x.rate + y.rate + z.rate) / 2;
      const alpha: number = (x.acceleration + y.acceleration + z.acceleration) / 2;
      const beta: number =
        (x.jerk +
          y.jerk +
          z.jerk +
          x.rate * x.acceleration +
          y.rate * y.acceleration +
          z.rate * z.acceleration) /
        2;
      // In body coordinates alpha' = R^T (beta - omega × alpha).
      return maxInertia * (beta + 3 * omega * alpha);
    },
  };
}
