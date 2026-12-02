import {
  AutoMovieEnginePlanarHull,
  AutoMovieEngineSolidVector,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHandVector,
} from "@automovie/interface";

/**
 * The small vector and curve mathematics the hand's pieces share: three-vectors
 * as plain arrays, smooth steps, a rounded maximum and the taut-tape perimeter
 * of a planar point set. Every piece of the hand imports it, so no piece keeps
 * a private copy.
 */
export namespace AutoMovieHumanHandVector {
  /** A whole turn, radians. */
  export const TWO_PI: number = 2 * Math.PI;

  /** The part of a vector across a unit heading, as a unit vector. */
  export function across(
    v: AutoMovieVector3Tuple,
    t: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    const k: number = AutoMovieEngineSolidVector.dot(v, t);
    return AutoMovieEngineVector3.normalizeTuple([
      v[0] - k * t[0],
      v[1] - k * t[1],
      v[2] - k * t[2],
    ]);
  }

  /** Mean of one coordinate of a ring of points. */
  export function mean(ring: AutoMovieVector3Tuple[], c: number): number {
    return (
      ring.reduce(
        (s: number, p: AutoMovieVector3Tuple): number => s + p[c]!,
        0,
      ) / ring.length
    );
  }

  /**
   * Maximum of two radii with one tangent: exact where they differ by more
   * than `k`, and rounded within `k` of each other by a quarter of the
   * overlap's square over `k` (Quilez's polynomial smooth maximum).
   */
  export function softMax(a: number, b: number, k: number): number {
    const h: number = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.max(a, b) + (h * h * k) / 4;
  }

  /**
   * Perimeter of the convex hull of points in a plane (Andrew's monotone
   * chain): a taut tape drawn round the section, the way a tape measure reads
   * a girth.
   */
  export function hull(points: IAutoMovieHumanHandVector.HullPoints): number {
    return points.length < 3
      ? 0
      : AutoMovieEnginePlanarHull.preparePerimeter(0, 1)(points);
  }
}
