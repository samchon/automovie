import type {
  IAutoMovieModelOutlinePoint,
  IAutoMovieProfilePoint,
} from "@automovie/interface";

import { sizeModelArc } from "./sizeModelArc";

/** An outline mirrored across the line `x = y`, where rows stand as columns. */
export function transposeModelOutline(
  outline: readonly IAutoMovieModelOutlinePoint[],
): IAutoMovieModelOutlinePoint[] {
  return outline.map((point): IAutoMovieModelOutlinePoint => {
    if ("part" in point) return point;
    if (!("center" in point)) return { x: point.y, y: point.x };
    const radii: IAutoMovieProfilePoint = sizeModelArc(point.radii);
    return {
      ...point,
      center: { x: point.center.y, y: point.center.x },
      radii: { x: radii.y, y: radii.x },
      from: 90 - point.from,
      to: 90 - point.to,
    };
  });
}
