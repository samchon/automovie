/**
 * Each segment's travel to a sample: its travel to the previous sample plus
 * the step between them, written over the step.
 *
 * @param before Each segment's travel to the previous sample.
 * @param more Each segment's step since the previous sample, overwritten.
 * @returns `more`, now each segment's travel to this sample.
 */
export function accumulateHumanAuditTravel(
  before: Float64Array,
  more: Float64Array,
): Float64Array {
  for (let s: number = 0; s < more.length; ++s) more[s] = before[s]! + more[s]!;
  return more;
}
