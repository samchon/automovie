/**
 * The seven measurements that seat one eye globe's meridian profile.
 *
 * `globeDiameterMm` and `limbalWidthMm` scale the biometric shell
 * (`humanEyeGlobeDerive`). No survey gives the recessions or the visible cap's
 * advance, so the caller states them.
 */
export interface IHumanEyeGlobeParams {
  /**
   * Transverse diameter of the seated eye globe in the head frame, mm.
   *
   * @exclusiveMinimum 0
   */
  readonly globeDiameterMm: number;

  /** Axial recession of the corneal apex behind the scaled profile, mm. */
  readonly apexRecessionMm: number;

  /** Axial recession at the equator behind the scaled profile, mm. */
  readonly equatorRecessionMm: number;

  /** Axial recession of the posterior pole behind the scaled profile, mm. */
  readonly posteriorRecessionMm: number;

  /**
   * Limbal blend width before scaling to `globeDiameterMm`, mm.
   *
   * @exclusiveMinimum 0
   */
  readonly limbalWidthMm: number;

  /** Forward advance of the visible anterior cap over the buried globe, mm. */
  readonly visibleCapAdvanceMm: number;

  /**
   * Axial span over which `visibleCapAdvanceMm` eases in toward the apex, mm.
   *
   * @exclusiveMinimum 0
   */
  readonly capBlendMm: number;
}
