/**
 * One Newton step, solved and not yet taken.
 */
export interface IProjectXpbdJointTreeStep {
  /**
   * Its Newton decrement in position units, `1/2 dx^T M dx` over the trace of
   * `M`; over `h^4` it is MuJoCo's acceleration decrement.
   */
  decrement: number;

  /**
   * Take the step: displace every dynamic body of the tree.
   */
  apply(): void;
}
