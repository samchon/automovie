import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieViewAxis } from "../../../geometry/loft/IAutoMovieViewAxis";
import { admitChartDirections } from "./admitChartDirections";
import { fixedAxis } from "./fixedAxis";

/** Straight axis: the station-0 plane moved along its normal `v × u`. */
export function straight(
  origin: AutoMovieVector3Tuple,
  u: AutoMovieVector3Tuple,
  v: AutoMovieVector3Tuple,
): IAutoMovieResult<IAutoMovieViewAxis.IAxis, IAutoMovieGeometryError, null> {
  return (
    admitChartDirections("straight", u, v) ?? {
      success: true,
      value: fixedAxis(origin, u, v),
    }
  );
}
