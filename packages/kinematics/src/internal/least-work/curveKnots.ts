import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { listCurveKnots } from "../mass-movement/listCurveKnots";

/** Every knot in pass order. The last knot of a pass stands for the start of the next. */
export function curveKnots(curve: IAutoMovieStagedCurve): number[] {
  return listCurveKnots(curve, -Infinity, Infinity, false);
}
