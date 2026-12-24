/**
 * Distance in metres at which each side of a contact stops short of the surface between them.
 *
 * Own: five times the accuracy. The error of either side then never carries it across, and at the
 * usual accuracy the two sides stand a millimetre apart, which reads as touching.
 *
 * @param accuracy Greatest error of a point of the drawn skin that is allowed, metres.
 */
export function humanContactClearance(accuracy: number): number {
  return 5 * accuracy;
}
