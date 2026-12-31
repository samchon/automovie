/** Cumulative scalp work and current residency of one mount. */
export interface IHumanHairProfile {
  /**
   * Cover buffers built, including new blends of an existing crop.
   *
   * @minimum 0
   */
  readonly cuts: number;

  /**
   * Requested attribute, index and picture bytes of the resident cuts,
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
   * Resident tinted surfaces.
   *
   * @minimum 0
   */
  readonly materials: number;
}
