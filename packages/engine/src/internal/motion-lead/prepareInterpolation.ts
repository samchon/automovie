import { prepareSegment } from "./prepareSegment";

/**
 * Piecewise-linear interpolation of a table over strictly increasing knots.
 */
export function prepareInterpolation(
  xs: readonly number[],
  ys: readonly number[],
): (x: number) => number {
  const segmentAt: (x: number) => number = prepareSegment(xs);
  return (x: number): number => {
    const k: number = segmentAt(x);
    const span: number = xs[k + 1]! - xs[k]!;
    return span === 0
      ? ys[k]!
      : ys[k]! + ((ys[k + 1]! - ys[k]!) * (x - xs[k]!)) / span;
  };
}
