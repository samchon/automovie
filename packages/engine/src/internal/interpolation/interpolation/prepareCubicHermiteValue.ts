/**
 * Prepare one scalar of a glTF cubic Hermite segment, read by its `u`.
 *
 * `outTangent` belongs to the left key and `inTangent` to the right, both per
 * second, so `span` in seconds scales them. The sampler and every range proof
 * share this evaluator, so a proof covers the polynomial playback uses.
 */
export function prepareCubicHermiteValue(
  left: number,
  outTangent: number,
  right: number,
  inTangent: number,
  span: number,
): (u: number) => number {
  return (u: number): number => {
    const u2: number = u * u;
    const u3: number = u2 * u;
    return (
      (2 * u3 - 3 * u2 + 1) * left +
      (u3 - 2 * u2 + u) * span * outTangent +
      (-2 * u3 + 3 * u2) * right +
      (u3 - u2) * span * inTangent
    );
  };
}
