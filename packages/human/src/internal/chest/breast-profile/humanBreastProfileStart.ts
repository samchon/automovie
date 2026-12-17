/**
 * The first reading of the projection's solve from the tapes: their excess
 * shared by the two domes, each lifting the tape over its own front, so
 * `(chest - underbust) / pi`.
 *
 * @param chest The chest tape at the bust point, mm.
 * @param underbust The underbust tape at the fold, mm.
 * @returns The projection, mm; 0 when the chest is not larger than the underbust.
 */
export function humanBreastProfileStart(
  chest: number,
  underbust: number,
): number {
  return Math.max(0, chest - underbust) / Math.PI;
}
