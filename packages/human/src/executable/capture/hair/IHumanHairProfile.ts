/** Cumulative scalp work and current residency of one mount. */
export interface IHumanHairProfile {
  /**
   * Cuts sampled, each indexing the cranial wall once.
   *
   * @minimum 0
   */
  readonly cuts: number;

  /**
   * Requested float32 attribute and index bytes of the resident cuts,
   * excluding GPU copies and driver overhead.
   *
   * @minimum 0
   */
  readonly bytes: number;

  /**
   * Roots of the shown cut, zero while no hair is shown.
   *
   * @minimum 0
   */
  readonly guides: number;

  /**
   * Retained raw RGBA bytes of the card images, without their mip levels.
   *
   * @minimum 0
   */
  readonly atlasBytes: number;

  /**
   * Lifetime card bakes, one for white strands and one per grey seed.
   *
   * @minimum 0
   */
  readonly coverageBuilds: number;

  /**
   * Resident tinted surfaces.
   *
   * @minimum 0
   */
  readonly materials: number;
}
