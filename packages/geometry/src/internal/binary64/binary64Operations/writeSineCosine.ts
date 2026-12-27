import { cosineNearZero } from "./cosineNearZero";
import { reduceAngle } from "./reduceAngle";
import { sineNearZero } from "./sineNearZero";

const REMAINDER: Float64Array = new Float64Array(2);

/**
 * Write the sine and the cosine of one angle after one reduction.
 *
 * Both have the bits of `sinBinary64` and `cosBinary64`.
 *
 * @reference [fdlibm](https://www.netlib.org/fdlibm/): the reduction by quarter turns, whose
 * remainder serves the polynomials of the sine and of the cosine alike
 * @param x Angle in radians. Both values are NaN for an infinite one.
 * @param out Receives the sine at `at` and the cosine after it.
 */
export function writeSineCosine(
  x: number,
  out: Float64Array,
  at: number,
): void {
  if (!(Math.abs(x) < Infinity)) {
    out[at] = NaN;
    out[at + 1] = NaN;
    return;
  }
  const turn: number = reduceAngle(x, REMAINDER);
  const rest: number = REMAINDER[0]!;
  const tail: number = REMAINDER[1]!;
  const sine: number = sineNearZero(rest, tail);
  const cosine: number = cosineNearZero(rest, tail);
  switch (turn) {
    case 0:
      out[at] = sine;
      out[at + 1] = cosine;
      return;
    case 1:
      out[at] = cosine;
      out[at + 1] = -sine;
      return;
    case 2:
      out[at] = -sine;
      out[at + 1] = -cosine;
      return;
    default:
      out[at] = -cosine;
      out[at + 1] = sine;
  }
}
