import type {
  IAutoMovieModelProducts,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Widths in metres along the three axes of the receiving slot. */
export function slotSpans({ min, max }: IAutoMovieModelProducts.IExtent): IAutoMovieVector3 {
  return { x: max.x - min.x, y: max.y - min.y, z: max.z - min.z };
}
