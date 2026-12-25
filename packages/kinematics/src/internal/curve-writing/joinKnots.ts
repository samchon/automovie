import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { IRootCurves } from "./IRootCurves";
import { splitCurve } from "./splitCurve";
import { standCurve } from "./standCurve";

/**
 * Give place and attitude their knots at the same seconds, as whoever steps along both reads them.
 *
 * What never moves becomes one piece, so a reader can see that it stands.
 */
export function joinKnots({ place, attitude }: IRootCurves): IRootCurves {
  if (stands(place) && stands(attitude)) {
    const interval = {
      start: place.times[0]!,
      end: place.times[place.times.length - 1]!,
    };
    const valuesOf = (curve: IAutoMovieStagedCurve): readonly number[] =>
      Array.from(
        { length: curve.width },
        (_, component) => curve.coefficients[4 * component]!,
      );
    return {
      place: standCurve("place", valuesOf(place), interval),
      attitude: standCurve("attitude", valuesOf(attitude), interval),
    };
  }
  return {
    place: splitCurve(place, attitude.times),
    attitude: splitCurve(attitude, place.times),
  };
}

function stands({ coefficients, width }: IAutoMovieStagedCurve): boolean {
  return coefficients.every(
    (value, at) => value === (at % 4 === 0 ? coefficients[at % (4 * width)] : 0),
  );
}
