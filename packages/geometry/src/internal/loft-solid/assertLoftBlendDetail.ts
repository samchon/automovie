/**
 * Validate an optional per-operation blend contour detail ceiling.
 *
 * @throws RangeError when `detail` is defined and not a positive finite number.
 */
export function assertLoftBlendDetail(detail: number | undefined): void {
  if (detail !== undefined && (detail <= 0 || detail === Infinity)) {
    throw new RangeError(
      `Loft blend detail must be a positive finite number, got ${detail}.`,
    );
  }
}
