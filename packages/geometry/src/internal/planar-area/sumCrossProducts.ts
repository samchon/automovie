import { overflowsBinary64 } from "../binary64/overflowsBinary64";

/**
 * Sum a closed ring's cross products in a translated XY frame.
 *
 * Return Infinity when rounding can obscure the sign or exceed the range.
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
  let magnitude: number = 0;
  for (let index: number = 1; index <= points.length; ++index) {
    const point: Point | undefined = points[index];
    const toX: number = point === undefined ? firstX : point[x] - originX;
    const toY: number = point === undefined ? firstY : point[y] - originY;
    // Reject an overflowing translation before multiplication by zero.
    if (overflowsBinary64(toX) || overflowsBinary64(toY)) return Infinity;
    const forward: number = fromX * toY;
    const backward: number = toX * fromY;
    magnitude += Math.abs(forward) + Math.abs(backward);
    // The unsigned sum bounds both products before subtraction.
    if (magnitude === Infinity) return Infinity;
    total += forward - backward;
    if (overflowsBinary64(total)) return Infinity;
    fromX = toX;
    fromY = toY;
  }
  // Each product sees two translations, a multiply, a difference and at
  // most n sums. Double that path length to enclose the rounded magnitude
  // and allow one minimum step per operation for gradual underflow.
  const steps: number = 2 * (points.length + 4);
  const uncertainty: number =
    steps * (Number.EPSILON * magnitude + Number.MIN_VALUE);
  return Math.abs(total) > uncertainty ? total : Infinity;
}
