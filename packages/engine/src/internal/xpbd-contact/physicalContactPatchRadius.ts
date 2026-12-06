import type { IAutoMovieVector3 } from "@automovie/interface";
import { dot as dotVector3 } from "../vectors/vector3/dot";
import type { IContactPatchRadiusFlat } from "./IContactPatchRadiusFlat";
import { convexContactPatchRadiusHull } from "./convexContactPatchRadiusHull";
import { fanContactPatchRadius } from "./fanContactPatchRadius";
import { tangentsContactPatchRadius } from "./tangentsContactPatchRadius";

/**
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
 * @param points The patch's world points, metres.
 * @param normal The patch's unit normal.
 * @returns The radius, metres; zero for a point patch.
 */
export function physicalContactPatchRadius(
  points: readonly IAutoMovieVector3[],
  normal: IAutoMovieVector3,
): number {
  const [first, second]: [IAutoMovieVector3, IAutoMovieVector3] =
    tangentsContactPatchRadius(normal);
  const hull: IContactPatchRadiusFlat[] = convexContactPatchRadiusHull(
    points.map(
      (point: IAutoMovieVector3): IContactPatchRadiusFlat => ({
        u: dotVector3(point, first),
        v: dotVector3(point, second),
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
    const p: IContactPatchRadiusFlat = hull[i]!;
    const q: IContactPatchRadiusFlat = hull[(i + 1) % hull.length]!;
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
    moment += fanContactPatchRadius(p, qu * eu + qv * ev) - fanContactPatchRadius(p, pu * eu + pv * ev);
  }
  return moment / area;
}
