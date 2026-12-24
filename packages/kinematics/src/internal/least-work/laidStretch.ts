import { AutoMovieGeometryMath, AutoMovieGeometrySurfaceLineOperations, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** Share by which the depths of the corners of one face may leave its plane by rounding. */
const ROUNDING = 1e-9;

/** The same of the product of two unit normals, and of a depth over the length of its line. */
const EVEN = 1e-14;

/** How many times as far as the line moves its surface is felt out, the widest first. */
const WIDTHS: readonly number[] = [16, 4, 2];

/** What is known of the surface that a line can meet while it moves. */
interface ILaidStretch {
  /** Greatest length by which the place moves for each metre that the line or the surface does. */
  readonly steep: number;

  /** Greatest way along the line between any two places that it can meet, metres. */
  readonly spread: number;

  /** Whether all of them lie on one flat face. */
  readonly flat: boolean;
}

/**
 * Bound how steep a convex solid is against a line all around the place at which the line meets it, or
 * give `null` where the line can leave it.
 *
 * Seen along the line, the depth at which a convex solid begins is a convex function of the place
 * across it. The corners of a square give its greatest depth inside of the square, and the plane that
 * touches it in the middle the least one. Where such a function is at least `a` on a disc of radius `r`
 * and at most `b` on one of radius `R` around it, it is no steeper than `(b − a) / (R − r)` on the inner
 * one. When the solid also turns by up to an angle, the corners move across the line and along it by
 * no more than that angle carries them, and the plane leans by it. So nothing is asked of the kind of
 * the solid but that it is convex.
 *
 * @param start Where the line starts half way, in the axes of the solid.
 * @param along Its unit direction there.
 * @param moved Metres that the line can move across against the solid from there.
 * @param turned Radians that the solid can turn from there.
 * @param distance Metres to the place that it meets half way.
 */
export function laidStretch(
  body: AutoMovieGeometrySurfaceLineOperations.ISurfaceLineBody,
  start: IAutoMovieVector3, along: IAutoMovieVector3, moved: number, turned: number, distance: number,
): ILaidStretch | null {
  const { addScaled, cross, dot, normalize } = AutoMovieGeometryVector3;
  const [sine, cosine] = [AutoMovieGeometryMath.sin(turned), AutoMovieGeometryMath.cos(turned)];
  const least: number = moved + sine * Math.abs(distance);
  if (!(least > 0) || cosine <= 0) return null;
  const axis: IAutoMovieVector3 = Math.abs(along.y) < 1 / 2 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
  const side: IAutoMovieVector3 = normalize(cross(along, axis));
  const other: IAutoMovieVector3 = cross(along, side);

  for (const width of WIDTHS) {
    const radius: number = width * least;
    // From so far back that a corner of a surface as steep as the line is wide still lies ahead.
    const back: number = 4 * radius;
    const meet = (a: number, b: number): { readonly depth: number; readonly normal: IAutoMovieVector3 } | null => {
      const from: IAutoMovieVector3 = addScaled(addScaled(addScaled(start, along, distance - back), side, a * radius), other, b * radius);
      const met = AutoMovieGeometrySurfaceLineOperations.meetSurfaceLine(body, from, along, 0);
      return met === null || dot(met.normal, along) >= 0 ? null : { depth: met.distance - back, normal: met.normal };
    };
    const middle = meet(0, 0);
    const corners = [meet(1, 1), meet(1, -1), meet(-1, -1), meet(-1, 1)].flatMap((one) => (one === null ? [] : [one]));
    if (middle === null || corners.length < 4) continue;

    const against: number = -dot(middle.normal, along);
    const open: number = AutoMovieGeometryMath.acos(Math.min(1, against)) + turned;
    const depths: readonly number[] = corners.map(({ depth }) => depth - middle.depth);
    const room: number = radius - Math.max(...depths.map(Math.abs)) * sine - Math.SQRT2 * radius * (1 - cosine) - moved;
    if (room <= 0 || open >= Math.PI / 2) continue;
    const spread: number = Math.max(0, ...depths) + Math.SQRT2 * radius * sine + AutoMovieGeometryMath.tan(open) * moved;
    const slope: number = spread / room;
    const steep: number = Math.sqrt(1 + slope * slope);

    const flat: boolean = corners.every(({ normal }) => 1 - dot(normal, middle.normal) <= EVEN)
      && Math.abs(depths.reduce((sum, depth) => sum + depth, 0)) <= ROUNDING * radius + EVEN * (Math.abs(distance) + back);
    // The corners of one face span a part of it, so the angle between its normal and the line is all that counts.
    return { steep: flat ? 1 / AutoMovieGeometryMath.cos(open) : steep, spread, flat };
  }
  return null;
}
