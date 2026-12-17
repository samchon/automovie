/** Multipliers of a person's chromophore fractions on one anatomical region. */
export interface IHumanSkinRegionPigment {
  /**
   * Factor on the epidermal melanin fraction.
   *
   * @minimum 0
   */
  readonly melanin: number;

  /**
   * Factor on the dermal blood fraction, capped at the public maximum.
   *
   * @minimum 0
   */
  readonly haemoglobin: number;
}
