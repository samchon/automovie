/**
 * Injectable relief parameters for the horseshoe-shaped dorsal nail fold
 * surrounding a nail plate's proximal root and lateral margins.
 *
 * Provisional limitation: `bandMm` and `heightShare` are geometric `ESTIMATE`
 * conventions until direct healthy-fold optical profilometry is incorporated.
 */
export interface IHumanNailFoldParams {
  /** Radial width of the raised fold band outside the plate outline, mm (`> 0`). */
  readonly bandMm: number;
  /** Peak fold crest height divided by the nail plate width (`> 0`). */
  readonly heightShare: number;
}
