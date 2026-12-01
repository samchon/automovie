/*
 * The support cascade's levels (`solveXpbdSupportCascade`): one quadratic
 * program over the shared feasible set, the rows whose holds are independent,
 * and the regularization and acceptance they are solved to.
 */
export namespace solveXpbdSupportLevels {
  /*
   * The Tikhonov weight: the square root of float64's machine epsilon.
   */
  export const REGULARIZATION: number = Math.sqrt(Number.EPSILON);

  /*
   * The rows' violation an interior-point solve may leave and still count as
   * solved: the wrench allocation's own acceptance
   * (`distributePhysicalSupportWrench`).
   */
  export const ACCEPTANCE: number = 1e-6;
}
