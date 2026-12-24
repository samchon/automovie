/** Factors on a person's skin in one region of the body. */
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

  /**
   * Factor on the thickness of the epidermis. Omitted, one.
   *
   * @exclusiveMinimum 0
   */
  readonly epidermis?: number;
}
