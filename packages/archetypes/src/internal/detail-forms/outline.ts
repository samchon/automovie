import type { ICellDress } from "./ICellDress";

/**
 * A rectangle in a section plane, sharp or turned round its four corners.
 *
 * @param a From where to where along the plane's first axis.
 * @param b From where to where along its second axis.
 * @param radius Radius of the corners in shares of the cell's shortest side, below half of
 *   what either side of the rectangle spans.
 */
export function outline(
  [a0, a1]: ICellDress.Span,
  [b0, b1]: ICellDress.Span,
  radius: number = 0,
): readonly ICellDress.IKnot[] {
  // A corner passes through the diagonal of its quarter circle.
  const diagonal: number = (1 - Math.SQRT1_2) * radius;
  return QUARTERS.flatMap(([x, y], order): readonly ICellDress.IKnot[] => {
    const a: ICellDress.Place = x > 0 ? a1 : a0;
    const b: ICellDress.Place = y > 0 ? b1 : b0;
    if (radius === 0) return [{ at: [a, b], corner: true }];
    const quarter: readonly ICellDress.IKnot[] = [
      { at: [a, moved(b, -y * radius)], corner: true },
      { at: [moved(a, -x * diagonal), moved(b, -y * diagonal)] },
      { at: [moved(a, -x * radius), b], corner: true },
    ];
    return order % 2 === 0 ? quarter : [...quarter].reverse();
  });
}

const QUARTERS = [[1, 1], [-1, 1], [-1, -1], [1, -1]] as const;

function moved(place: ICellDress.Place, by: number): ICellDress.Place {
  return typeof place === "number" ? [place, by] : [place[0], place[1] + by];
}
