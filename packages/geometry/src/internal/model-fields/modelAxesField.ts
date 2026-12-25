import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ModelField } from "./ModelField";
import type { ModelFieldUnit } from "./ModelFieldUnit";

/** A vector whose three numbers are in one unit; `null` for a direction, which may be of any length. */
export function modelAxesField(
  unit: ModelFieldUnit,
): ModelField.IRecord<IAutoMovieVector3> {
  return {
    fields: { x: { number: unit }, y: { number: unit }, z: { number: unit } },
  };
}
