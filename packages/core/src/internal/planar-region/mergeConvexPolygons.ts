import type { IAutoMovieProfilePoint } from "@automovie/interface";

/**
 * Join the triangles of a region into convex polygons by removing every shared
 * edge whose two ends stay convex.
 *
 * Follows `hertel_mehlhorn_idx` of Parry `b3c3584ce9`,
 * `src/transformation/hertel_mehlhorn.rs` (Apache-2.0), which bounds the result
 * at four times the fewest possible pieces.
 *
 * @param points Corners the triangles name; two polygons share an edge by its
 *   indices.
 * @param triangles Flat index triples, counterclockwise.
 * @returns Counterclockwise polygons as indices into `points`, in no stated
 *   order.
 */
export function mergeConvexPolygons(
  points: readonly IAutoMovieProfilePoint[],
  triangles: readonly number[],
): number[][] {
  const polygons: number[][] = [];
  for (let i: number = 0; i < triangles.length; i += 3)
    polygons.push(triangles.slice(i, i + 3));
  for (let first: number = 0; first < polygons.length; ++first)
    for (let i: number = 0; i < polygons[first]!.length; ) {
      const one: readonly number[] = polygons[first]!;
      const next: number = (i + 1) % one.length;
      const other: IOtherPolygon | null = findEdge(
        polygons,
        first + 1,
        one[next]!,
        one[i]!,
      );
      if (other === null) {
        ++i;
        continue;
      }
      const two: readonly number[] = polygons[other.polygon]!;
      const end: number = (other.edge + 1) % two.length;
      if (
        clockwise(
          points[one[(one.length + i - 1) % one.length]!]!,
          points[one[i]!]!,
          points[two[(end + 1) % two.length]!]!,
        ) ||
        clockwise(
          points[two[(two.length + other.edge - 1) % two.length]!]!,
          points[one[next]!]!,
          points[one[(next + 1) % one.length]!]!,
        )
      ) {
        ++i;
        continue;
      }
      polygons[first] = [...around(one, next), ...around(two, end)];
      // The last polygon takes the joined one's slot, which the search above
      // reads again.
      const last: number[] = polygons.pop()!;
      if (other.polygon < polygons.length) polygons[other.polygon] = last;
      i = 0;
    }
  return polygons;
}

/** A polygon that runs along an edge, and where on it the edge starts. */
interface IOtherPolygon {
  readonly polygon: number;
  readonly edge: number;
}

function findEdge(
  polygons: readonly (readonly number[])[],
  start: number,
  from: number,
  to: number,
): IOtherPolygon | null {
  for (let polygon: number = start; polygon < polygons.length; ++polygon) {
    const ring: readonly number[] = polygons[polygon]!;
    for (let edge: number = 0; edge < ring.length; ++edge)
      if (ring[edge] === from && ring[(edge + 1) % ring.length] === to)
        return { polygon, edge };
  }
  return null;
}

/** A ring from one corner on, without the corner before it. */
function around(ring: readonly number[], from: number): number[] {
  return Array.from(
    { length: ring.length - 1 },
    (_: unknown, k: number): number => ring[(from + k) % ring.length]!,
  );
}

function clockwise(
  before: IAutoMovieProfilePoint,
  corner: IAutoMovieProfilePoint,
  after: IAutoMovieProfilePoint,
): boolean {
  return (
    (corner.x - before.x) * (after.y - corner.y) -
      (corner.y - before.y) * (after.x - corner.x) <
    0
  );
}
