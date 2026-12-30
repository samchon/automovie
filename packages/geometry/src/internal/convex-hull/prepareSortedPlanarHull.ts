import { orient2d } from "../binary64/orient2d";

/**
 * Prepare Andrew's monotone chain walk over a sorted planar projection.
 *
 * Point references are kept and each chain's terminal corner is omitted.
 * Callers handle degenerate results and duplicates.
 */
export function prepareSortedPlanarHull<
  X extends string | number,
  Y extends string | number,
>(
  x: X,
  y: Y,
): <Point extends Readonly<Record<X | Y, number>>>(
  sorted: readonly Point[],
) => Point[] {
  type Corner = Readonly<Record<X | Y, number>>;

  /** Cross the two projected displacements from the first point. */
  function turn(o: Corner, a: Corner, b: Corner): number {
    return orient2d(o[x], o[y], a[x], a[y], b[x], b[y]);
  }

  /** Walk one side of the hull, leaving its last corner for the other. */
  function chain<Point extends Corner>(
    sorted: readonly Point[],
    first: number,
    end: number,
    step: 1 | -1,
  ): Point[] {
    const out: Point[] = [];
    for (let index: number = first; index !== end; index += step) {
      const p: Point = sorted[index]!;
      while (
        out.length >= 2 &&
        turn(out[out.length - 2]!, out[out.length - 1]!, p) <= 0
      )
        out.pop();
      out.push(p);
    }
    out.pop();
    return out;
  }

  return <Point extends Corner>(sorted: readonly Point[]): Point[] => {
    const lower: Point[] = chain(sorted, 0, sorted.length, 1);
    const upper: Point[] = chain(sorted, sorted.length - 1, -1, -1);
    for (const point of upper) lower.push(point);
    return lower;
  };
}
