/** Cumulative scalp work and current residency of one mount. */
export interface IHumanHairProfile {
  /**
   * Cuts sampled, each indexing the cranial wall once.
   *
   * @minimum 0
   */
  readonly cuts: number;

  /**
   * Geometry buffers built.
   *
   * @minimum 0
   */
  readonly buffers: number;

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
   * Retained raw RGBA bytes of the coverage and grey atlases.
   *
   * @minimum 0
   */
  readonly atlasBytes: number;

  /**
   * Lifetime atlas builds, one for the shared coverage and one for grey.
   *
   * @minimum 0
   * @maximum 2
   */
  readonly coverageBuilds: number;

  /**
   * Resident tinted surfaces.
   *
   * @minimum 0
   */
  readonly materials: number;
}
