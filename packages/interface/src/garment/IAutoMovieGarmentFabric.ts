/** Linear orthotropic membrane with uncoupled yarns and isotropic bending. */
export interface IAutoMovieGarmentFabric {
  /** @minLength 1 */
  readonly id: string;
  /**
   * Areal density in kg/m².
   *
   * @exclusiveMinimum 0
   */
  readonly density: number;
  /**
   * Full thickness in metres.
   *
   * @exclusiveMinimum 0
   */
  readonly thickness: number;
  /**
   * Dimensionless coefficient of friction against the wearer and lower layers.
   *
   * @minimum 0
   */
  readonly friction: number;
  /**
   * Warp extensional stiffness in N/m.
   *
   * @exclusiveMinimum 0
   */
  readonly warp: number;
  /**
   * Weft extensional stiffness in N/m.
   *
   * @exclusiveMinimum 0
   */
  readonly weft: number;
  /**
   * Engineering shear stiffness in N/m.
   *
   * @exclusiveMinimum 0
   */
  readonly shear: number;
  /**
   * Flexural rigidity per unit width in N m.
   *
   * @exclusiveMinimum 0
   */
  readonly bending: number;
  /**
   * Kelvin-Voigt retardation time in seconds.
   *
   * @minimum 0
   */
  readonly damping: number;
}
