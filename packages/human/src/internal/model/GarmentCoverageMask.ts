import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";

/**
 * Disjoint convex portions of a single skin triangle in homogeneous
 * barycentric coordinates. Clip successively by the three signed corner
 * values of each boundary using exact rational half-plane clipping,
 * retaining each rejected portion exactly once. The positive denominator is
 * the sum of a point's three weights.
 */
export class GarmentCoverageMask {
  private polygons: Point[][] = [
    [
      [1n, 0n, 0n],
      [0n, 1n, 0n],
      [0n, 0n, 1n],
    ],
  ];

  /** Difference stays in this mask. Return the portion taken by the region. */
  public take(planes: readonly Point[]): GarmentCoverageMask {
    const result: GarmentCoverageMask = new GarmentCoverageMask();
    result.polygons = [];
    const outside: Point[][] = [];
    for (let polygon of this.polygons) {
      for (const plane of planes) {
        const kept: Point[] = [];
        const removed: Point[] = [];
        let previous: Point = polygon[polygon.length - 1]!;
        let before: bigint = this.side(plane, previous);
        for (const point of polygon) {
          const after: bigint = this.side(plane, point);
          if ((before < 0n && after > 0n) || (before > 0n && after < 0n)) {
            const a: bigint = after < 0n ? -after : after;
            const b: bigint = before < 0n ? -before : before;
            const x: bigint = previous[0] * a + point[0] * b;
            const y: bigint = previous[1] * a + point[1] * b;
            const z: bigint = previous[2] * a + point[2] * b;
            const scale: bigint = this.gcd(this.gcd(x, y), z);
            const crossing: Point = [x / scale, y / scale, z / scale];
            kept.push(crossing);
            removed.push(crossing);
          }
          if (after >= 0n) kept.push(point);
          if (after <= 0n) removed.push(point);
          previous = point;
          before = after;
        }
        if (
          removed.length >= 3 &&
          removed.some((point: Point): boolean => this.side(plane, point) < 0n)
        )
          outside.push(removed);
        polygon = kept;
        if (polygon.length < 3) break;
      }
      if (polygon.length >= 3) result.polygons.push(polygon);
    }
    this.polygons = outside;
    return result;
  }

  public empty(): boolean {
    return this.polygons.length === 0;
  }

  /** Return a detached mutable copy preserving this mask's exact rational polygons. */
  public clone(): GarmentCoverageMask {
    const copy: GarmentCoverageMask = new GarmentCoverageMask();
    copy.polygons = this.polygons.map((polygon: Point[]): Point[] => polygon.slice());
    return copy;
  }

  /** Mean of each convex patch's corners for diagnostic rays, never an area certificate. */
  public interiors(): [number, number, number][] {
    return this.polygons.map((polygon) => {
      const mean: [number, number, number] = [0, 0, 0];
      for (const corner of polygon) {
        const denominator = (corner[0] + corner[1] + corner[2]) * BigInt(polygon.length);
        for (let i = 0; i < 3; ++i)
          mean[i]! += AutoMovieGeometryBinary64Operations.roundDyadicQuotient(
            { significand: corner[i]!, exponent: 0 }, { significand: denominator, exponent: 0 },
          );
      }
      return mean;
    });
  }

  /** Area relative to the whole skin triangle. Only the final ratios round. */
  public fraction(): number {
    let area: number = 0;
    for (const polygon of this.polygons) {
      const a: Point = polygon[0]!;
      for (let i: number = 2; i < polygon.length; ++i) {
        const b: Point = polygon[i - 1]!;
        const c: Point = polygon[i]!;
        const determinant: bigint = a[0] * (b[1] * c[2] - b[2] * c[1]) +
          a[1] * (b[2] * c[0] -
            b[0] * c[2]) + a[2] * (b[0] * c[1] -
            b[1] * c[0]);
        const denominator: bigint = (a[0] +
          a[1] +
          a[2]) *
          (b[0] +
          b[1] +
          b[2]) *
          (c[0] +
          c[1] +
          c[2]);
        area += AutoMovieGeometryBinary64Operations.roundDyadicQuotient(
          { significand: determinant, exponent: 0 }, { significand: denominator, exponent: 0 },
        );
      }
    }
    return area;
  }

  private side(plane: Point, point: Point): bigint {
    return plane[0] * point[0] + plane[1] * point[1] + plane[2] * point[2];
  }

  private gcd(a: bigint, b: bigint): bigint {
    while (b !== 0n) [a, b] = [b, a % b];
    return a;
  }
}

type Point = readonly [bigint, bigint, bigint];
