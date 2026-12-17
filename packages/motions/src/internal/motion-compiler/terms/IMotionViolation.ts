/** One requirement a coupled solve leaves unmet. */
export interface IMotionViolation {
  /** The violated term's operand address. */
  readonly path: string;

  /** How far it is missed, in the unit of its constraint. */
  readonly amount: number;
}
