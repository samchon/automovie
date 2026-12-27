import type {
  IAutoMovieModelOutlinePoint,
  IAutoMovieVector2,
} from "@automovie/interface";

import { ellipseAxes } from "./ellipseAxes";

/** Multiply an outline about its origin, its arcs still arcs and its bows still bows. */
export function scaleOutline(
  items: readonly IAutoMovieModelOutlinePoint[],
  by: IAutoMovieVector2,
): IAutoMovieModelOutlinePoint[] {
  const point = ({ x, y }: IAutoMovieVector2): IAutoMovieVector2 => ({
    x: x * by.x,
    y: y * by.y,
  });
  return items.map((item): IAutoMovieModelOutlinePoint => {
    if ("center" in item)
      return { ...item, center: point(item.center), radii: point(ellipseAxes(item)) };
    if ("x" in item) return point(item);
    if ("bow" in item) return { ...item, bow: point(item.bow) };
    throw new RangeError("Resolve the outline anchor before construction");
  });
}
