import {
  IAutoMovieVector3,
  type IAutoMovieHullEdge,
} from "@automovie/interface";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";
import { prepareClosestPointOnSegmentXZ } from "../../segment-geometry/segmentDistanceOperations";

/** One hull edge with its prepared nearest-point reader. */
interface IPreparedHullEdge {
  /** The edge's first corner. */
  start: IAutoMovieVector3;

  /** The edge's second corner. */
  end: IAutoMovieVector3;

  /** Read the edge point nearest a point on the XZ plane. */
  closest: (point: Pick<IAutoMovieVector3, "x" | "z">) => IAutoMovieVector3;
}

/**
 * Prepare a reader of the hull edge nearest a point, its tip-over axis.
 *
 * A single-vertex hull gives a zero-length edge there; a reader of an empty
 * hull throws. Endpoints alias the hull's own points, and ties keep the first
 * edge.
 */
export function prepareNearestHullEdge(
  hull: readonly IAutoMovieVector3[],
): (point: IAutoMovieVector3) => IAutoMovieHullEdge {
  if (hull.length === 0)
    return (): never => {
    throw new Error("Nearest hull edge needs a nonempty hull.");
  };
  if (hull.length === 1)
    return (point: IAutoMovieVector3): IAutoMovieHullEdge => ({
      start: hull[0]!,
      end: hull[0]!,
      distance: AutoMovieEngineVector3.horizontalDistance(point, hull[0]!),
    });
  const edges: readonly IPreparedHullEdge[] = hull
    .slice(0, hull.length === 2 ? 1 : hull.length)
    .map((start: IAutoMovieVector3, i: number): IPreparedHullEdge => {
      const end: IAutoMovieVector3 = hull[(i + 1) % hull.length]!;
      return {
        start,
        end,
        closest: prepareClosestPointOnSegmentXZ(
          start,
          end,
        ),
      };
    });
  return (point: IAutoMovieVector3): IAutoMovieHullEdge => {
    let best: IAutoMovieHullEdge = {
      start: hull[0]!,
      end: hull[1]!,
      distance: Infinity,
    };
    for (const { start, end, closest } of edges) {
      const distance: number = AutoMovieEngineVector3.horizontalDistance(
        point,
        closest(point),
      );
      if (distance < best.distance) best = { start, end, distance };
    }
    return best;
  };
}
