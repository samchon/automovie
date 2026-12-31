import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPlanarHull,
  AutoMovieGeometryPlanarGeometry,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanSkinContour } from "./IHumanSkinContour";
import type { IHumanSkinPlane } from "./IHumanSkinPlane";
import type { IHumanSkinTape } from "./IHumanSkinTape";

const hullOf = AutoMovieGeometryPlanarHull.prepareVertices("x", "y");
const lengthOf = AutoMovieGeometryPlanarHull.prepareBoundaryLength("x", "y");

/**
 * The contour around a point, or else the one whose hull lies nearest, as clad-body's
 * `_perpendicular_limb_contour` picks it. A joint line runs inside its own limb. Skin
 * that touches in a fold leaves crumbs, whose centres can lie nearer than the limb's.
 *
 * @returns `null` where the plane meets no skin.
 */
export function findHumanSkinTape(
  contours: readonly IHumanSkinContour[],
  point: IAutoMovieVector3,
  plane: IHumanSkinPlane,
): IHumanSkinTape | null {
  let best: IHumanSkinTape | null = null;
  let least: number = Infinity;
  for (const contour of contours) {
    const flat: IAutoMovieVector2[] = contour.points.map((one) => {
      const delta: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(one, point);
      return { x: AutoMovieGeometryVector3.dot(delta, plane.left), y: AutoMovieGeometryVector3.dot(delta, plane.front) };
    });
    const hull: IAutoMovieVector2[] = cornersOf(hullOf(flat));
    const mean = (axis: "x" | "y"): number =>
      hull.reduce((sum, one) => sum + one[axis], 0) / hull.length;
    // Contours that lie one in another are told apart by the outer one's girth.
    const girth: number = lengthOf(hull);
    const distance: number = AutoMovieGeometryPlanarGeometry.placeInRing({ x: 0, y: 0 }, hull) > 0
      ? -girth
      : AutoMovieGeometryMath.hypot(mean("x"), mean("y"));
    if (distance >= least) continue;
    least = distance;
    best = { contour, flat, hull, girth };
  }
  return best;
}

/**
 * The corners of a hull, without the points that lie on a side up to planar rounding.
 *
 * Each side runs from a kept corner over every point it passes, so of two points at one
 * corner the last stays. An outline without area keeps its two ends, or its one place.
 */
function cornersOf(hull: readonly IAutoMovieVector2[]): IAutoMovieVector2[] {
  const rounding: number = AutoMovieGeometryPlanarGeometry.planarRounding(hull);
  // The point farthest from another one lies on no side.
  const away: number[] = hull.map(({ x, y }) =>
    AutoMovieGeometryMath.hypot(x - hull[0]!.x, y - hull[0]!.y),
  );
  const start: number = away.indexOf(Math.max(...away));
  const at = (i: number): IAutoMovieVector2 => hull[(start + i) % hull.length]!;
  const corners: IAutoMovieVector2[] = [at(0)];
  let from: number = 0;
  for (let to: number = 2; to <= hull.length; ++to)
    for (let i: number = from + 1; i < to; ++i)
      if (!AutoMovieGeometryPlanarGeometry.pointOnSegment(at(i), at(from), at(to), rounding)) {
        from = to - 1;
        corners.push(at(from));
        break;
      }
  return corners;
}
