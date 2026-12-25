import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPlanarGeometry as Planar,
  AutoMovieGeometryPlanarHull,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector2, IAutoMovieVector3 } from "@automovie/interface";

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
      const delta: IAutoMovieVector3 = V.subtract(one, point);
      return { x: V.dot(delta, plane.left), y: V.dot(delta, plane.front) };
    });
    const hull: IAutoMovieVector2[] = dropCollinear(hullOf(flat));
    const mean = (axis: "x" | "y"): number =>
      hull.reduce((sum, one) => sum + one[axis], 0) / hull.length;
    const turns: number[] = hull.map((a, i): number => {
      const b: IAutoMovieVector2 = hull[(i + 1) % hull.length]!;
      return a.x * b.y - a.y * b.x;
    });
    const around: boolean = turns.every((turn) => turn > 0) ||
      turns.every((turn) => turn < 0);
    // Contours that lie one in another are told apart by the outer one's girth.
    const girth: number = lengthOf(hull);
    const distance: number = around ? -girth : AutoMovieGeometryMath.hypot(mean("x"), mean("y"));
    if (distance >= least) continue;
    least = distance;
    best = { contour, flat, hull, girth };
  }
  return best;
}

/** Drop hull vertices that lie on the straight segment between their neighbours up to planar rounding. */
function dropCollinear(hull: IAutoMovieVector2[]): IAutoMovieVector2[] {
  if (hull.length <= 3) return hull;
  const rounding: number = Planar.planarRounding(hull);
  let kept: IAutoMovieVector2[] = hull;
  for (;;) {
    const next: IAutoMovieVector2[] = [];
    const n: number = kept.length;
    for (let i: number = 0; i < n; ++i) {
      const a: IAutoMovieVector2 = kept[(i - 1 + n) % n]!;
      const b: IAutoMovieVector2 = kept[i]!;
      const c: IAutoMovieVector2 = kept[(i + 1) % n]!;
      const dx: number = c.x - a.x;
      const dy: number = c.y - a.y;
      const cross: number = dx * (b.y - a.y) - dy * (b.x - a.x);
      if (Math.abs(cross) > rounding * AutoMovieGeometryMath.hypot(dx, dy)) next.push(b);
    }
    if (next.length === kept.length || next.length < 3) return next.length >= 3 ? next : kept;
    kept = next;
  }
}
