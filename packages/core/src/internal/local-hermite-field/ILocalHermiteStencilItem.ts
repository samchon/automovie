/** One weighted interval secant in a station's derivative stencil. */
export interface ILocalHermiteStencilItem {
  /** Station interval whose secant is weighted. */
  interval: number;

  /** Dimensionless weight of that secant. */
  factor: number;
}
