import type {
  IAutoMovieModelBow,
  IAutoMovieModelOutlinePoint,
  IAutoMovieVector2,
} from "@automovie/interface";

import { bowPlaces } from "./bowPlaces";
import { ellipsePoints } from "./ellipsePoints";

/**
 * Corners that each entry of a closed outline stands for. A bow runs from the last
 * corner of the entry before it to the first corner of the one after it.
 *
 * @param within Metres an edge may lie off a bow. Omit for what a drawing permits.
 */
export function outlineWays(
  items: readonly IAutoMovieModelOutlinePoint[],
  within?: number,
): IAutoMovieVector2[][] {
  const ways: (IAutoMovieVector2[] | IAutoMovieModelBow)[] = items.map(
    (item) => {
      if ("center" in item) return ellipsePoints(item);
      if ("x" in item) return [item];
      if ("bow" in item) return item;
      throw new RangeError("Resolve the outline anchor before construction");
    },
  );
  return ways.map((way, i) => {
    if (Array.isArray(way)) return way;
    const before = ways.at(i - 1)!;
    const after = ways[(i + 1) % ways.length]!;
    if (!Array.isArray(before) || !Array.isArray(after))
      throw new RangeError("A bow needs a point before it and a point after it");
    return bowPlaces(before.at(-1)!, after[0]!, way, within).map(({ x, y }) => ({ x, y }));
  });
}
