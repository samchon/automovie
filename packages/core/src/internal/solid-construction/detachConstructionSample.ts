import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { detachConstructionFinding } from "./detachConstructionFinding";

/** Take ownership of a chart answer even when its source reuses scratch tuples. */
export function detachConstructionSample<T extends AutoMovieVector3Tuple | AutoMovieVector3Tuple[] | IAutoMovieSolidSurface.IJet>(
  result: IAutoMovieResult<T, IAutoMovieGeometryError, null>,
  copy: (value: T) => T,
): IAutoMovieResult<T, IAutoMovieGeometryError, null> {
  if (result.success && result.warnings === undefined)
    return { success: true, value: copy(result.value) };
  const warnings: Pick<typeof result, "warnings"> = result.warnings === undefined
    ? {}
    : { warnings: result.warnings.map(detachConstructionFinding) };
  return result.success
    ? { success: true, value: copy(result.value), ...warnings }
    : {
        success: false,
        value: null,
        errors: result.errors.map(detachConstructionFinding),
        ...warnings,
      };
}
