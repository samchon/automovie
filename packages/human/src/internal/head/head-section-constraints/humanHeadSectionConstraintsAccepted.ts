/**
 * Verify the actual native residual within 128 binary64 epsilons of its
 * length scale, the source-constraint roundoff convention. This is not bit
 * identity with sixty bisections, anatomical tolerance or admission of failed
 * geometry.
 */
export function humanHeadSectionConstraintsAccepted(residual: number, target: number): boolean {
  return (
    Math.abs(residual) !== Infinity &&
    Math.abs(residual) <= 128 * Number.EPSILON * Math.max(1, target)
  );
}
