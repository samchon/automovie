import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { AutoMovieEngineVector3 as V } from "../../math/AutoMovieEngineVector3";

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
): IPreparedAttitude {
  const forward: IAutoMovieVector3 = V.fromHeading(heading);
  const left: IAutoMovieVector3 = V.create(forward.z, 0, -forward.x);
  const up: IPreparedAxis = prepareUnitAxis(lift, jerk);
  const nose: IPreparedAxis = prepareUnitAxis(
    V.cross(left, lift),
    V.cross(left, jerk),
  );
  return {
    at: (t: number): IAttitude => {
      const y: IAxis = up.at(t);
      const z: IAxis = nose.at(t);
      const x: IAutoMovieVector3 = V.cross(y.value, z.value);
      const spin: number = V.dot(z.rate, x);
      const rate: IAutoMovieVector3 = V.addScaled(
        V.cross(y.value, y.rate),
        y.value,
        spin,
      );
      return {
        rotation: (): IAutoMovieQuaternion =>
          AutoMovieEngineMath.quaternionFromBasis(x, y.value, z.value),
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
      const y: IBounds = up.bounds(from, to);
      const z: IBounds = nose.bounds(from, to);
      const x: IBounds = {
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

/** A vector and its first two time derivatives in world axes. */
interface IAxis {
  value: IAutoMovieVector3;
  rate: IAutoMovieVector3;
  acceleration: IAutoMovieVector3;
}

/** The world angular rates and the orientation of the rotor frame. */
interface IAttitude {
  rotation: () => IAutoMovieQuaternion;
  rate: IAutoMovieVector3;
  moment: (inertia: IAutoMovieVector3) => IAutoMovieVector3;
}

/** Norm bounds on successive derivatives of a unit axis. */
interface IBounds {
  rate: number;
  acceleration: number;
  jerk: number;
}

/** Prepared orientation and a bound on the body moment rate. */
interface IPreparedAttitude {
  at: (t: number) => IAttitude;
  momentSlope: (from: number, to: number, maxInertia: number) => number;
}

/** Prepared normalization of an affine vector. */
interface IPreparedAxis {
  at: (t: number) => IAxis;
  bounds: (from: number, to: number) => IBounds;
}

/** Evaluate a normalized affine vector and bound its rates on any subspan. */
function prepareUnitAxis(
  origin: IAutoMovieVector3,
  slope: IAutoMovieVector3,
): IPreparedAxis {
  const slopeSquared: number = V.dot(slope, slope);
  const slopeLength: number = Math.sqrt(slopeSquared);
  const nearest: number =
    slopeSquared === 0 ? 0 : -V.dot(origin, slope) / slopeSquared;
  const area: number = V.length(V.cross(origin, slope));
  return {
    at: (t: number): IAxis => {
      const raw: IAutoMovieVector3 = V.addScaled(origin, slope, t);
      const inverse: number = 1 / V.length(raw);
      const value: IAutoMovieVector3 = V.scale(raw, inverse);
      const radialRate: number = V.dot(value, slope);
      const rate: IAutoMovieVector3 = V.scale(
        V.addScaled(slope, value, -radialRate),
        inverse,
      );
      return {
        value,
        rate,
        acceleration: V.addScaled(
          V.scale(rate, -2 * radialRate * inverse),
          value,
          -V.dot(rate, rate),
        ),
      };
    },
    bounds: (from: number, to: number): IBounds => {
      const radius: number = V.length(
        V.addScaled(origin, slope, AutoMovieEngineMath.clamp(nearest, from, to)),
      );
      const rate: number = area / (radius * radius);
      const relative: number = slopeLength / radius;
      const acceleration: number = rate * (rate + 2 * relative);
      return {
        rate,
        acceleration,
        jerk:
          2 * (rate + relative) * acceleration +
          rate * (rate * rate + 2 * relative * relative),
      };
    },
  };
}
