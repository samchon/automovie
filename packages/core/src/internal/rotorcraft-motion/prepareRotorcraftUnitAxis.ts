import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieCoreMath } from "../../math/algebra/AutoMovieCoreMath";
import { AutoMovieCoreVector3 as V } from "../../math/algebra/AutoMovieCoreVector3";
import type { IRotorcraftArcAxis } from "./IRotorcraftArcAxis";
import type { IRotorcraftArcBounds } from "./IRotorcraftArcBounds";
import type { IRotorcraftPreparedArcAxis } from "./IRotorcraftPreparedArcAxis";

/** Evaluate a normalized affine vector and bound its rates on any subspan. */
export function prepareRotorcraftUnitAxis(
  origin: IAutoMovieVector3,
  slope: IAutoMovieVector3,
): IRotorcraftPreparedArcAxis {
  const slopeSquared: number = V.dot(slope, slope);
  const slopeLength: number = Math.sqrt(slopeSquared);
  const nearest: number =
    slopeSquared === 0 ? 0 : -V.dot(origin, slope) / slopeSquared;
  const area: number = V.length(V.cross(origin, slope));
  return {
    at: (t: number): IRotorcraftArcAxis => {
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
    bounds: (from: number, to: number): IRotorcraftArcBounds => {
      const radius: number = V.length(
        V.addScaled(origin, slope, AutoMovieCoreMath.clamp(nearest, from, to)),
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
