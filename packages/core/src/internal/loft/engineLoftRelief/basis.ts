import { powBinary64 } from "../../binary64/binary64Operations";

/**
 * Read the uniform cubic B-spline span holding a parameter.
 *
 * Returns the span's first control index, its four weights and their
 * derivatives.
 */
export function basis(x: number, count: number): [number, number[], number[]] {
  const i: number = Math.min(count - 4, Math.max(0, Math.floor(x)));
  const f: number = x - i;
  return [
    i,
    [
      powBinary64(1 - f, 3) / 6,
      (3 * powBinary64(f, 3) - 6 * f ** 2 + 4) / 6,
      (-3 * powBinary64(f, 3) + 3 * f ** 2 + 3 * f + 1) / 6,
      powBinary64(f, 3) / 6,
    ],
    [
      -((1 - f) ** 2) / 2,
      (3 * f ** 2 - 4 * f) / 2,
      (-3 * f ** 2 + 2 * f + 1) / 2,
      f ** 2 / 2,
    ],
  ];
}
