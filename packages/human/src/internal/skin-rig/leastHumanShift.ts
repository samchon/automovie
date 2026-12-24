/**
 * Length in metres below which a shift of a skin vertex is dropped: a tenth of the accuracy, so that
 * the shifts dropped at one vertex by several targets stay within it.
 *
 * Source: at the usual accuracy it is the 0.01 mm of MakeHuman community, MPFB2 `d9648f3`,
 * `SIGNIFICANT_SHIFT_MINIMUM` of `src/mpfb/services/faceservice.py`, 0.0001 of its units of a
 * decimetre.
 *
 * @param accuracy Greatest error of a point of the drawn skin that is allowed, metres.
 */
export function leastHumanShift(accuracy: number): number {
  return accuracy / 10;
}
