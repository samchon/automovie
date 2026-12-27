import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";

/**
 * Disjoint convex portions of a skin triangle in homogeneous barycentric
 * coordinates. Each corner carries the line of the edge ending there.
 * A cut therefore intersects two original lines, with no recursive growth
 * of the integer weights. Their sum is the positive denominator.
 *
 * @reference [Foundations of Computer Vision, §38.4](https://visionbook.mit.edu/homogeneous_coordinates.html):
 *   the intersection of two homogeneous lines by their cross product.
 */
export class GarmentCoverageMask {
  private polygons: readonly Polygon[] = WHOLE;

  /** Difference stays in this mask. Return the portion taken by the region. */
  public take(planes: readonly Point[]): GarmentCoverageMask {
    const result: GarmentCoverageMask = new GarmentCoverageMask();
    const inside: Polygon[] = [];
    const outside: Polygon[] = [];
    const cuts: Point[] = [];
    for (const [x, y, z] of planes) {
      // Every corner has nonnegative barycentric weights.
      if (x >= 0n && y >= 0n && z >= 0n) continue;
      cuts.push([x, y, z]);
      if (x < 0n && y < 0n && z < 0n) break;
    }
    if (cuts.length === 0) {
      result.polygons = this.polygons;
      this.polygons = outside;
      return result;
    }
    for (let polygon of this.polygons) {
      for (const plane of cuts) {
        if (plane[0] < 0n && plane[1] < 0n && plane[2] < 0n) {
          outside.push(polygon);
          polygon = [];
          break;
        }
        const kept: ICorner[] = [];
        const removed: ICorner[] = [];
        let negative: boolean = false;
        let before: bigint = side(plane, polygon[polygon.length - 1]!.point);
        for (const corner of polygon) {
          const { point, incoming } = corner;
          const after: bigint = side(plane, point);
          if ((before < 0n && after > 0n) || (before > 0n && after < 0n)) {
            const crossing: Point = intersection(incoming, plane);
            kept.push({
              point: crossing,
              incoming: before < 0n ? plane : incoming,
            });
            removed.push({
              point: crossing,
              incoming: before > 0n ? plane : incoming,
            });
          }
          // A corner exactly on the cut closes both sides. Only the side
          // entered at that corner acquires a new incoming edge.
          if (after >= 0n)
            kept.push(after === 0n && before < 0n ? { point, incoming: plane } : corner);
          if (after <= 0n)
            removed.push(after === 0n && before > 0n ? { point, incoming: plane } : corner);
          if (after < 0n) negative = true;
          before = after;
        }
        if (removed.length >= 3 && negative) outside.push(removed);
        polygon = kept;
        if (polygon.length < 3) break;
      }
      if (polygon.length >= 3) inside.push(polygon);
    }
    result.polygons = inside;
    this.polygons = outside;
    return result;
  }

  public empty(): boolean {
    return this.polygons.length === 0;
  }

  /** The triangle centre has equal barycentric weights. Include the boundary of each remaining polygon. */
  public containsCentre(): boolean {
    return this.polygons.some((polygon) => {
      let a: Point = polygon[polygon.length - 1]!.point;
      for (const { point: b } of polygon) {
        // The corners keep their initial winding even on the discarded side of a cut.
        if (
          a[0] * (b[1] - b[2]) + a[1] * (b[2] - b[0]) + a[2] * (b[0] - b[1]) < 0n
        )
          return false;
        a = b;
      }
      return true;
    });
  }

  /** A cut replaces the polygon list and never edits its corners. */
  public clone(): GarmentCoverageMask {
    const copy: GarmentCoverageMask = new GarmentCoverageMask();
    copy.polygons = this.polygons;
    return copy;
  }

  /** Mean of each convex patch's corners for diagnostic rays, never an area certificate. */
  public interiors(): [number, number, number][] {
    return this.polygons.map((polygon) => {
      const mean: [number, number, number] = [0, 0, 0];
      for (const { point: corner } of polygon) {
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
    if (this.polygons === WHOLE) return 1;
    let area: number = 0;
    for (const polygon of this.polygons) {
      const a: Point = polygon[0]!.point;
      for (let i: number = 2; i < polygon.length; ++i) {
        const b: Point = polygon[i - 1]!.point;
        const c: Point = polygon[i]!.point;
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

}

type Point = readonly [bigint, bigint, bigint];
type Polygon = readonly ICorner[];

interface ICorner {
  readonly point: Point;
  readonly incoming: Point;
}

const WHOLE: readonly Polygon[] = [
  [
    { point: [1n, 0n, 0n], incoming: [0n, 1n, 0n] },
    { point: [0n, 1n, 0n], incoming: [0n, 0n, 1n] },
    { point: [0n, 0n, 1n], incoming: [1n, 0n, 0n] },
  ],
];

function side(plane: Point, point: Point): bigint {
  return plane[0] * point[0] + plane[1] * point[1] + plane[2] * point[2];
}

/** Strictly opposite signs on the edge guarantee a finite crossing. */
function intersection(a: Point, b: Point): Point {
  const x: bigint = a[1] * b[2] - a[2] * b[1];
  const y: bigint = a[2] * b[0] - a[0] * b[2];
  const z: bigint = a[0] * b[1] - a[1] * b[0];
  return x + y + z > 0n ? [x, y, z] : [-x, -y, -z];
}
