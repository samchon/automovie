import type { Bounds } from "../path-playing/Bounds";
import { multiplyBounds } from "../path-playing/multiplyBounds";

/**
 * Greatest sizes of the four numbers of an attitude and of their derivatives, from those of its
 * three axes.
 *
 * With `e` the axes, the attitude turns by `w`, half of the sum of `e × e'`, and its numbers `q`
 * follow `q' = w q / 2`. A constant turn beside it changes no size.
 */
export function boundTurn(axes: readonly [Bounds, Bounds, Bounds]): Bounds {
  const [w0, w1, w2, w3]: readonly number[] = axes
    .map(([size, first, second, third, fourth]) =>
      multiplyBounds(
        [size, first, second, third, 0],
        [first, second, third, fourth, 0],
      ),
    )
    .reduce<readonly number[]>(
      (sum, one) => sum.map((value, order) => value + one[order]! / 2),
      [0, 0, 0, 0],
    );
  const q1: number = w0! / 2;
  const q2: number = (w1! + w0! * q1) / 2;
  const q3: number = (w2! + 2 * w1! * q1 + w0! * q2) / 2;
  const q4: number = (w3! + 3 * w2! * q1 + 3 * w1! * q2 + w0! * q3) / 2;
  return [1, q1, q2, q3, q4];
}
