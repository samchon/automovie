import type {
  IAutoMovieModelEdge,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import { clipPlanarPolygonEdge } from "../planar-region/clipPlanarPolygonEdge";
import type { IModelForm } from "./IModelForm";
import { convexCell } from "./convexCell";
import { edgeRows } from "./edgeRows";

/**
 * A convex prism about `z = 0` whose flat ends round off toward every side, or null without a
 * volume. Where the outline has less room than that takes, an end stops at the last row that has
 * some.
 *
 * @param outline A convex outline in counterclockwise order.
 * @param depth More than twice the radius of the edge.
 */
export function roundedPrism(
  outline: readonly IAutoMovieVector2[],
  depth: number,
  edge: IAutoMovieModelEdge,
  moments: boolean = true,
): IModelForm | null {
  const points: IAutoMovieVector3[] = [];
  for (const { first: inset, second: down } of edgeRows(edge)) {
    let row: readonly IAutoMovieVector2[] = outline;
    if (inset > 0)
      for (const [i, from] of outline.entries())
        row =
        within(row, from, outline[(i + 1) % outline.length]!, inset);
    for (const { x, y } of row)
      points.push({ x, y, z: depth / 2 - down }, { x, y, z: down - depth / 2 });
  }
  return convexCell(points, moments);
}

/** What of a convex outline lies at least this far to the left of a side. */
function within(
  outline: readonly IAutoMovieVector2[], a: IAutoMovieVector2, b: IAutoMovieVector2, inset: number,
): readonly IAutoMovieVector2[] {
  const [x, y] = [b.x - a.x, b.y - a.y];
  const size: number = hypotBinary64(x, y);
  if (size === 0) return outline;
  return clipPlanarPolygonEdge(
    outline,
    (point) => (x * (point.y - a.y) - y * (point.x - a.x)) / size,
    inset,
    (from, to, near, far) => {
      const share: number = (inset - near) / (far - near);
      return {
        x: from.x + share * (to.x - from.x),
        y: from.y + share * (to.y - from.y),
      };
    },
  );
}
