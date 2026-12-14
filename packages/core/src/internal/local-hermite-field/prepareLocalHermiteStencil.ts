import type { ILocalHermiteStencilItem } from "./ILocalHermiteStencilItem";

/**
 * Weight the interval secants into station `j`'s physical derivative.
 *
 * Interior stations use the nonuniform quadratic stencil, end stations the
 * unclipped one-sided quadratic, and exactly two paths their common secant.
 */
export function prepareLocalHermiteStencil(
  h: readonly number[],
  count: number,
  j: number,
): ILocalHermiteStencilItem[] {
  if (count === 2) return [{ interval: 0, factor: 1 }];
  const left: number = j === 0 ? 0 : j === count - 1 ? j - 2 : j - 1;
  const right: number = left + 1,
    scale: number = Math.max(h[left]!, h[right]!);
  // Equivalent dimensionless ratios avoid overflowing hLeft+hRight.
  const a: number = h[left]! / scale,
    b: number = h[right]! / scale;
  const leftShare: number = a / (a + b),
    rightShare: number = b / (a + b);
  return j === 0
    ? [
        { interval: left, factor: 1 + leftShare },
        { interval: right, factor: -leftShare },
      ]
    : j === count - 1
      ? [
          { interval: right, factor: 1 + rightShare },
          { interval: left, factor: -rightShare },
        ]
      : [
          { interval: left, factor: rightShare },
          { interval: right, factor: leftShare },
        ];
}
