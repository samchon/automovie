import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

/*
 * The torsional friction radius of a contact patch: the moment arm `r` for
 * which the most moment Coulomb friction gives about the patch's normal is
 * `mu r N`, with the normal force `N` spread uniformly over the patch's extent.
 *
 * A patch pressed uniformly over an area `A` slips about its normal against a
 * friction traction `mu N / A` at every point, whose moment about the centroid
 * is `mu N (1 / A) integral |x - c| dA` (Johnson 1985, "Contact Mechanics",
 * section 7.1; a disc of radius `a` gives `2a / 3`, a square of half-side `a`
 * gives `a (sqrt 2 + asinh 1) / 3`). The extent is the convex hull of the
 * patch's points in the plane normal to `normal`. Its integral is closed form:
 * the hull fans from its area centroid into triangles, and the triangle on an
 * edge at distance `p` from the centroid, spanning `s` from `s0` to `s1` along
 * the edge's line, contributes `F(s1) - F(s0)` with
 * `F(s) = p / 6 (s sqrt(p^2 + s^2) + p^2 asinh(s / p))`, the polar integral of
 * `r^2` up to the line `r = p / cos(theta)`. Points that span only a segment of
 * length `L` press a line, whose mean distance from its midpoint is `L / 4`;
 * a single point has no lever and gives zero.
 * Parameter points: The patch's world points, metres.
 * Parameter normal: The patch's unit normal.
 * Returns: The radius, metres; zero for a point patch.
 */
export function physicalContactPatchRadius(
  points: readonly IAutoMovieVector3[],
  normal: IAutoMovieVector3,
): number {
  const [first, second]: [IAutoMovieVector3, IAutoMovieVector3] =
    tangents(normal);
  const hull: IFlat[] = convexHull(
    points.map(
      (point: IAutoMovieVector3): IFlat => ({
        u: AutoMovieEngineVector3.dot(point, first),
        v: AutoMovieEngineVector3.dot(point, second),
      }),
    ),
  );
  if (hull.length < 2) return 0;
  if (hull.length === 2)
    return Math.hypot(hull[1]!.u - hull[0]!.u, hull[1]!.v - hull[0]!.v) / 4;

  // The hull's area and area centroid (the shoelace formula), its corners
  // counterclockwise.
  let area: number = 0;
  let cu: number = 0;
  let cv: number = 0;
  for (let i: number = 0; i < hull.length; i++) {
    const p: IFlat = hull[i]!;
    const q: IFlat = hull[(i + 1) % hull.length]!;
    const cross: number = p.u * q.v - q.u * p.v;
    area += cross / 2;
    cu += ((p.u + q.u) * cross) / 6;
    cv += ((p.v + q.v) * cross) / 6;
  }
  cu /= area;
  cv /= area;

  let moment: number = 0;
  for (let i: number = 0; i < hull.length; i++) {
    const pu: number = hull[i]!.u - cu;
    const pv: number = hull[i]!.v - cv;
    const qu: number = hull[(i + 1) % hull.length]!.u - cu;
    const qv: number = hull[(i + 1) % hull.length]!.v - cv;
    const length: number = Math.hypot(qu - pu, qv - pv);
    const eu: number = (qu - pu) / length;
    const ev: number = (qv - pv) / length;
    // The centroid lies strictly inside a hull of positive area, so every
    // edge's line keeps a positive distance from it.
    const p: number = pu * ev - pv * eu;
    moment += fan(p, qu * eu + qv * ev) - fan(p, pu * eu + pv * ev);
  }
  return moment / area;
}

/*
 * A point of the patch in its tangent plane, metres.
 */
interface IFlat {
  /*
   * Along the first tangent.
   */
  u: number;

  /*
   * Along the second tangent.
   */
  v: number;
}

/*
 * `F(s)`: the integral of the distance from the centroid over the triangle
 * between the centroid and the stretch of an edge's line up to `s`, the edge's
 * line at distance `p` and `s` measured along it from the foot of that
 * distance.
 */
function fan(p: number, s: number): number {
  return (p / 6) * (s * Math.hypot(p, s) + p * p * Math.asinh(s / p));
}

/*
 * Two unit tangents completing a unit normal to a right-handed frame, the
 * first perpendicular to the normal's smallest component's axis.
 */
function tangents(
  normal: IAutoMovieVector3,
): [IAutoMovieVector3, IAutoMovieVector3] {
  const seed: IAutoMovieVector3 =
    Math.abs(normal.x) <= Math.abs(normal.y) &&
    Math.abs(normal.x) <= Math.abs(normal.z)
      ? { x: 1, y: 0, z: 0 }
      : Math.abs(normal.y) <= Math.abs(normal.z)
        ? { x: 0, y: 1, z: 0 }
        : { x: 0, y: 0, z: 1 };
  const first: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.cross(normal, seed),
  );
  return [first, AutoMovieEngineVector3.cross(normal, first)];
}

/*
 * The convex hull of plane points, counterclockwise from the lowest `u` then
 * `v`, collinear and repeated points dropped (Andrew's monotone chain, 1979):
 * one point for coincident points, two for collinear ones.
 */
function convexHull(points: readonly IFlat[]): IFlat[] {
  const sorted: IFlat[] = [...points].sort(
    (a: IFlat, b: IFlat): number => a.u - b.u || a.v - b.v,
  );
  function turn(o: IFlat, a: IFlat, b: IFlat): number {
    return (a.u - o.u) * (b.v - o.v) - (a.v - o.v) * (b.u - o.u);
  }
  function chain(ordered: readonly IFlat[]): IFlat[] {
    const out: IFlat[] = [];
    for (const point of ordered) {
      while (
        out.length >= 2 &&
        turn(out[out.length - 2]!, out[out.length - 1]!, point) <= 0
      )
        out.pop();
      if (
        out.length === 0 ||
        out[out.length - 1]!.u !== point.u ||
        out[out.length - 1]!.v !== point.v
      )
        out.push(point);
    }
    return out;
  }
  const lower: IFlat[] = chain(sorted);
  const upper: IFlat[] = chain([...sorted].reverse());
  // Each chain ends where the other starts; coincident points leave both
  // chains the one point.
  const hull: IFlat[] = [...lower.slice(0, -1), ...upper.slice(0, -1)];
  return hull.length === 0 ? lower : hull;
}
