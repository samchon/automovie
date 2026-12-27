/**
 * Keep the original signed turn, including either seam endpoint. For more
 * distant copies take the remainder before any subtraction between phases.
 */
export function chartPhase(v: number, period: number): number {
  return v >= -period && v <= period ? v : v % period;
}
