import type { IAutoMovieVector2 } from "@automovie/interface";

import type { ModelField } from "./ModelField";

/** A point of a plane, metres. */
export function modelPlaneField(): ModelField.IRecord<IAutoMovieVector2> {
  return { fields: { x: { number: "m" }, y: { number: "m" } } };
}
