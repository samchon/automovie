import { cubicHermiteValue } from "./cubicHermiteValue";

/**
 * Prepare one scalar of a glTF cubic Hermite segment, read by its `u`.
 *
 * `outTangent` belongs to the left key and `inTangent` to the right, both per
 * second, so `span` in seconds scales them. The polynomial is
 * {@link cubicHermiteValue}'s, so this reader and the flat track sampler agree
 * bit for bit.
 */
export function prepareCubicHermiteValue(
  left: number,
  outTangent: number,
  right: number,
  inTangent: number,
  span: number,
): (u: number) => number {
  return (u: number): number =>
    cubicHermiteValue(left, outTangent, right, inTangent, span, u);
}
