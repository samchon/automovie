import type { IAutoMovieModelPart } from "@automovie/interface";

import type { IEquineFordConstantsBar } from "./IEquineFordConstantsBar";

/**
 * A bar's cylinder or capsule.
 */
export function shapeEquineFordBarReads(
  bar: IAutoMovieModelPart,
): IEquineFordConstantsBar {
  const geometry: IAutoMovieModelPart["geometry"] = bar.geometry;
  if (
    geometry.type !== "primitive" ||
    (geometry.shape.type !== "capsule" && geometry.shape.type !== "cylinder")
  )
    throw new RangeError(`The crossing needs the actual ${bar.id} bar`);
  return {
    capsule: geometry.shape.type === "capsule",
    radius: geometry.shape.radius,
    height: geometry.shape.height,
  };
}
