import type { IAutoMovieVector3 } from "@automovie/interface";

import { insphere } from "../../binary64/insphere";
import { orient3d } from "../../binary64/orient3d";

/**
 * Prepare whether points lie strictly inside a tetrahedron's circumsphere
 * using exact adaptive-precision Shewchuk `orient3d` and `insphere`.
 *
 * Under the shared right-hand sign convention (`delaunayVolume = -orient3d`),
 * a positively oriented tetrahedron has `orient3d(a, b, c, d) < 0` and a point
 * `p` lies strictly inside its circumsphere iff `insphere(a, b, c, d, p) < 0`.
 * For an inverted tetrahedron (`orient3d > 0`), strictly inside is
 * `insphere > 0`. Flat tetrahedra (`orient3d === 0`) return `false`.
 *
 * Parameter points: The points.
 * Parameter t: The tetrahedron.
 * Returns: A reader of whether a point lies strictly inside; false for a flat
 * tetrahedron or cospherical points.
 */
export function prepareDelaunayCircumscribesImplementation(
  points: readonly IAutoMovieVector3[],
  t: readonly [number, number, number, number],
): (p: IAutoMovieVector3) => boolean {
  const a: IAutoMovieVector3 = points[t[0]]!;
  const b: IAutoMovieVector3 = points[t[1]]!;
  const c: IAutoMovieVector3 = points[t[2]]!;
  const d: IAutoMovieVector3 = points[t[3]]!;
  const ax: number = a.x, ay: number = a.y, az: number = a.z;
  const bx: number = b.x, by: number = b.y, bz: number = b.z;
  const cx: number = c.x, cy: number = c.y, cz: number = c.z;
  const dx: number = d.x, dy: number = d.y, dz: number = d.z;
  const orientation: number = orient3d(
    ax,
    ay,
    az,
    bx,
    by,
    bz,
    cx,
    cy,
    cz,
    dx,
    dy,
    dz,
  );
  if (orientation === 0) return (): boolean => false;
  if (orientation < 0)
    return (p: IAutoMovieVector3): boolean =>
      insphere(
        ax,
        ay,
        az,
        bx,
        by,
        bz,
        cx,
        cy,
        cz,
        dx,
        dy,
        dz,
        p.x,
        p.y,
        p.z,
      ) < 0;
  return (p: IAutoMovieVector3): boolean =>
    insphere(
      ax,
      ay,
      az,
      bx,
      by,
      bz,
      cx,
      cy,
      cz,
      dx,
      dy,
      dz,
      p.x,
      p.y,
      p.z,
    ) > 0;
}
