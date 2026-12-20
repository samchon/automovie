import { overflowsBinary64 } from "../binary64/overflowsBinary64";

/**
 * Sum a closed ring's cross products in a translated XY frame.
 *
 * Returns Infinity once a coordinate, product or partial sum overflows.
 */
export function sumCrossProducts<
  X extends string | number,
  Y extends string | number,
  Point extends Readonly<Record<X | Y, number>>,
>(
  points: readonly Point[],
  x: X,
  y: Y,
  originX: number,
  originY: number,
): number {
  const firstX: number = points[0]![x] - originX;
  const firstY: number = points[0]![y] - originY;
  if (
    overflowsBinary64(firstX) ||
    overflowsBinary64(firstY)
  )
    return Infinity;
  let fromX: number = firstX;
  let fromY: number = firstY;
  let total: number = 0;
  for (let index: number = 1; index <= points.length; ++index) {
    const point: Point | undefined = points[index];
    const toX: number = point === undefined ? firstX : point[x] - originX;
    const toY: number = point === undefined ? firstY : point[y] - originY;
    const forward: number = fromX * toY;
    const backward: number = toX * fromY;
    total += forward - backward;
    // Detects overflow of this code's own translation, products and sum, not
    // an invalid input, before opposite infinities can meet.
    if (
      overflowsBinary64(toX) ||
      overflowsBinary64(toY) ||
      overflowsBinary64(forward) ||
      overflowsBinary64(backward) ||
      overflowsBinary64(total)
    )
      return Infinity;
    fromX = toX;
    fromY = toY;
  }
  return total;
}
