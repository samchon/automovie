/**
 * Dividing a rounded displacement by squared time loses half the digits
 * when the place in metres exceeds seconds squared over sqrt(EPSILON).
 * Principal axes have unit length. The centres can be much farther away.
 */
export function needsMassRates(
  seconds: number,
  begin: Float64Array,
  end: Float64Array,
): boolean {
  const limit = seconds * seconds / Math.sqrt(Number.EPSILON);
  if (limit <= 1) return true;
  for (let start = 0; start < begin.length; start += 12)
    for (let i = start; i < start + 3; ++i)
      if (Math.abs(begin[i]!) >= limit || Math.abs(end[i]!) >= limit)
        return true;
  return false;
}
