/**
 * One joint's linearised rows at the present poses.
 */
export interface IProjectXpbdJointTreeJointRows {
  /**
   * The rows' Jacobian on the parent's `(dx, dtheta)`, row-major.
   */
  parent: number[][];

  /**
   * The rows' Jacobian on the child's `(dx, dtheta)`, row-major.
   */
  child: number[][];

  /**
   * The rows' right-hand side, `-C`.
   */
  right: number[];
}
