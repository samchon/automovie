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
   * Retained raw RGBA bytes of the coverage atlas.
   *
   * @minimum 0
   */
  readonly atlasBytes: number;

  /**
   * Lifetime coverage atlas builds.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly coverageBuilds: number;

  /**
   * Resident tinted surfaces.
   *
   * @minimum 0
   */
  readonly materials: number;
}
