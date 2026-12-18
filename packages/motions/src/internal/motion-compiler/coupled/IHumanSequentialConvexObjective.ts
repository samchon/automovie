/**
 * A cost convexified about an iterate (`ConvexObjective`), written in the step
 * `d` from the iterate: `value + gradient d + d curvature d / 2` over its own
 * variables.
 */
export interface IHumanSequentialConvexObjective {
  /** The cost at the iterate. */
  value: number;

  /** The variables it reads, each once. */
  index: readonly number[];

  /** The gradient in those variables. */
  gradient: readonly number[];

  /** The positive semidefinite curvature in those variables. */
  curvature: readonly (readonly number[])[];
}
