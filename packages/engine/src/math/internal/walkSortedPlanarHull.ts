/*
 * Prepare the walk of Andrew's monotone chains over a lexicographically sorted
 * planar projection. Retain the original point references and omit each chain's
 * terminal corner. Callers own degenerate results and duplicate handling.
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

  /*
   * Cross product of the two projected displacements from the first point.
   */
  function turn(o: Corner, a: Corner, b: Corner): number {
    return (a[x] - o[x]) * (b[y] - o[y]) - (a[y] - o[y]) * (b[x] - o[x]);
  }

  /*
   * Walk one side of the hull and leave its last corner for the other side.
   */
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
