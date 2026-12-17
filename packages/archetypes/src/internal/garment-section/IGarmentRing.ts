import type { IAutoMovieVector2 as Point } from "@automovie/interface";

/** Arc-length reader of the outward parallel curve of a section's convex hull. */
export interface IGarmentRing {
  /** Convex hull perimeter before the offset. */
  readonly hull: number;
  /** Parallel curve perimeter, the hull perimeter plus 2π times the offset. */
  readonly length: number;
  /** Point at a counter-clockwise arc length, taken modulo the perimeter. */
  readonly at: (s: number) => Point;
  /**
   * Arc length where the curve crosses the line through the origin along
   * the unit direction, on its positive or negative ray.
   */
  readonly cross: (direction: Point, positive: boolean) => number | null;
  /** Walk from one arc length to another through the side the predicate accepts. */
  readonly between: (
    from: number,
    to: number,
    side: (p: Point) => boolean,
  ) => (
    t: number,
  ) => Point;
}
