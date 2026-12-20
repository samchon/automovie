/** A resolved componentwise PCHIP field. */
export interface IPchipField {
  /** Station derivatives in component units per coordinate unit. */
  derivatives: number[][];

  /**
   * Local [cubic, quadratic, derivative, value] powers by interval and
   * component.
   */
  coefficients: number[][][];
}
