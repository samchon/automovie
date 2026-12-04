import type { IAutoMovieModelPart } from "@automovie/interface";
import { type IBar } from "../EquineFordConstants";

/**
 * A bar's cylinder or capsule.
 */
export function shape(bar: IAutoMovieModelPart): IBar {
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
