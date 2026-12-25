/**
 * Length in metres below which a shift of a skin vertex is dropped: a tenth of the accuracy, so that
 * the shifts dropped at one vertex by several targets stay within it (0.01 mm at the usual 0.1 mm accuracy).
 *
 * @param accuracy Greatest error of a point of the drawn skin that is allowed, metres.
 */
export function leastHumanShift(accuracy: number): number {
  return accuracy / 10;
}
