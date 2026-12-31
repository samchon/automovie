import type {
  IAutoMovieModelBow,
  IAutoMovieModelShapePath,
  IAutoMovieVector3,
} from "@automovie/interface";

import { bowPlaces } from "./bowPlaces";
import { ellipsePoints } from "./ellipsePoints";
import { fixedEndPath } from "./fixedEndPath";
import { helixPoints } from "./helixPoints";
import { resolvedEnd } from "./resolvedEnd";
import { roundPathCorners } from "./roundPathCorners";

/** Ends of the bars of a path, along its arcs and bowed ways as well. */
export function pathPoints(
  { points, closed, fixedEnds, helix, bendRadius }: Pick<
    IAutoMovieModelShapePath, "points" | "closed" | "fixedEnds" | "helix" | "bendRadius"
  >,
): IAutoMovieVector3[] {
  if (bendRadius !== undefined) {
    if (helix || fixedEnds)
      throw new RangeError("A corner radius needs a path of straight spans.");
    return roundPathCorners(points.map((p) => {
      if ("center" in p || "bow" in p) throw new RangeError("Expected a point at a path corner.");
      return "part" in p ? resolvedEnd(p) : p;
    }), bendRadius, !!closed);
  }
  if (helix) {
    if (closed || fixedEnds)
      throw new RangeError("A helix must be open and cannot also have a fixed-end bend");
    return helixPoints(points, helix);
  }
  if (fixedEnds) {
    if (closed || points.length !== 2)
      throw new RangeError("A fixed-end path needs two endpoints and cannot close");
    const ends = points.map((item) => {
      if ("center" in item || "bow" in item)
        throw new RangeError("A fixed-end path needs two point anchors");
      return "part" in item ? resolvedEnd(item) : item;
    });
    return fixedEndPath(ends[0]!, ends[1]!, fixedEnds);
  }
  const ways: (IAutoMovieVector3[] | IAutoMovieModelBow)[] = points.map((
    item,
  ) => {
    if ("center" in item)
      return ellipsePoints(item).map(({ x, y }) => ({ x, y, z: 0 }));
    if ("bow" in item) return item;
    return ["part" in item ? resolvedEnd(item) : item];
  });
  return ways.flatMap((way, i) => {
    if (Array.isArray(way)) return way;
    const before = i > 0 || closed ? ways.at(i - 1)! : null;
    const after = i + 1 < ways.length ? ways[i + 1]! : closed ? ways[0]! : null;
    if (!Array.isArray(before) || !Array.isArray(after))
      throw new RangeError("A bow needs a point before it and a point after it");
    const [from, to] = [before.at(-1)!, after[0]!];
    return bowPlaces(from, to, way)
      .map(({ x, y, share }) => ({ x, y, z: from.z + (to.z - from.z) * share }));
  });
}
