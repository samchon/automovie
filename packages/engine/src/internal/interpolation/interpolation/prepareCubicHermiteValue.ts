/**
 * Prepare one scalar component of a segment of glTF cubic Hermite
 * interpolation, read by the segment's `u`.
 *
 * `outTangent` belongs to the left key and `inTangent` to the right; both are
 * derivatives per second, so the segment `span` scales them before the
 * Hermite basis is applied. The sampler and every range proof share this
 * evaluator: a validator proving a different polynomial than playback uses is
 * no proof.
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
