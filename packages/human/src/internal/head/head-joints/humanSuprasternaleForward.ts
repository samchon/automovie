/**
 * Suprasternale ahead of cervicale, per neck base girth: 138 mm between the two
 * on the midsize man (Robbins 1983, UMTRI-83-53-2) over ANSUR 1988's men's mean
 * height difference, 81 mm, and neck base girth, 408.4 mm.
 */
const SHARE: number = 0.2736;

/**
 * Level distance from cervicale forward to suprasternale, in the unit of the girth.
 *
 * @param neckBaseCircumference Girth of the neck base, which measures the size of the person's neck here.
 */
export function humanSuprasternaleForward(neckBaseCircumference: number): number {
  return SHARE * neckBaseCircumference;
}
