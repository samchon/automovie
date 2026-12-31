import type {
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelFigures,
  IAutoMovieModelValue,
} from "@automovie/interface";

import type { IModelMeasure } from "./IModelMeasure";
import type { IModelRange } from "./IModelRange";
import { closeModelRange } from "./closeModelRange";
import { modelBound } from "./modelBound";
import { sourceText } from "./sourceText";

/** The range a size is taken from; a single published size is a range without width. */
export function modelBand(
  input: IAutoMovieModelBand<IAutoMovieModelDeclaration.IExpression<never>> | IAutoMovieModelValue | IAutoMovieModelFigures,
  constants?: Map<object, IModelMeasure>,
): IModelRange {
  if ("minimum" in input) {
    const { minimum, maximum, unit } = input;
    if (typeof minimum === "number" && typeof maximum === "number")
      return exact(input as IAutoMovieModelBand);
    const low: IModelMeasure =
      typeof minimum === "number" ? { value: minimum } : modelBound(minimum, unit, constants);
    const high: IModelMeasure =
      typeof maximum === "number" ? { value: maximum } : modelBound(maximum, unit, constants);
    return {
      band: { ...input, ...closeModelRange(low, high, !!input.whole) },
      minimumError: low.error ?? 0,
      maximumError: high.error ?? 0,
    };
  }
  if ("value" in input) {
    const { value, ...rest } = input;
    return exact({ minimum: value, maximum: value, ...rest });
  }
  let minimum: number = Infinity;
  let maximum: number = -Infinity;
  for (const row of Object.values(input.rows)) {
    const value: number | undefined = row?.[input.dimension];
    if (value === undefined) continue;
    minimum = Math.min(minimum, value);
    maximum = Math.max(maximum, value);
  }
  if (minimum > maximum || (input.least !== undefined && input.least > minimum)
    || (input.most !== undefined && input.most < maximum))
    throw new RangeError(`Missing or inconsistent observations in ${sourceText(input.source)}`);
  return exact({
    unit: input.unit,
    source: input.source,
    minimum: input.least ?? minimum,
    maximum: input.most ?? maximum,
  });
}

/** Published numbers, which no arithmetic has rounded. */
function exact(band: IAutoMovieModelBand): IModelRange {
  return { band, minimumError: 0, maximumError: 0 };
}
