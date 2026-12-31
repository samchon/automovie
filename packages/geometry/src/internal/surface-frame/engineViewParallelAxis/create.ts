import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieViewAxis } from "../../../geometry/loft/IAutoMovieViewAxis";
import type { IAutoMovieViewParallelAxis } from "../../../geometry/loft/IAutoMovieViewParallelAxis";
import { admitChartDirections } from "../engineViewAxis/admitChartDirections";
import { prepareOriginAxis } from "./prepareOriginAxis";

/** Admit fixed planes and their coordinate curves, reporting the faults of both. */
export function create(
  origin: IAutoMovieViewParallelAxis.IOrigin,
  u: AutoMovieVector3Tuple,
  v: AutoMovieVector3Tuple,
): IAutoMovieResult<IAutoMovieViewAxis.IAxis, IAutoMovieGeometryError, null> {
  const askew: IAutoMovieResult.IFailure<null, IAutoMovieGeometryError> | null =
    admitChartDirections("parallel", u, v);
  const axis: IAutoMovieResult<IAutoMovieViewAxis.IAxis, IAutoMovieGeometryError, null> =
    prepareOriginAxis("parallel", origin, u, v);
  if (askew === null) return axis;
  return {
    ...askew,
    errors: axis.success ? askew.errors : [...askew.errors, ...axis.errors],
    ...(axis.warnings && { warnings: axis.warnings }),
  };
}
