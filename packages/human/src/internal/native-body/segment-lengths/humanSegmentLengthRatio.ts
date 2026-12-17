/**
 * Reject invalid millimetre lengths and unusable scale factors, including
 * overflow and underflow from two independently finite measurements.
 */
export function humanSegmentLengthRatio(
  value: number,
  reference: number,
  field: string,
): number {
  const ratio: number = value / reference;
  if (!(value > 0 && reference > 0 && ratio > 0 && Number.isFinite(ratio)))
    throw new Error("segment length ratio must be finite and positive: " + field);
  return ratio;
}
