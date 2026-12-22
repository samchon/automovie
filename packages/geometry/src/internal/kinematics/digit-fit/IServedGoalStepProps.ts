import type { IIncrementalLdlFactor } from "../../dense-linear-algebra/IIncrementalLdlFactor";

/** Inputs of `prepareServedGoalStep` at one linearization and damping. */
export interface IServedGoalStepProps {
  /** Goal Jacobian, restricted to the free variables. */
  goal: readonly (readonly number[])[];

  /** Goal residual. */
  residual: readonly number[];

  /** Normal matrix of `goal`. */
  gram: number[][];

  /** Positive damping of each free variable. */
  damping: readonly number[];

  /** Primary Jacobian over all variables. */
  primary: readonly (readonly number[])[];

  /** Normal matrix of `primary` over the free variables. */
  primaryGram: number[][];

  /** Positive damping of each free variable at the primary level. */
  primaryDamping: readonly number[];

  /** Receives the factor of the damped primary normal matrix. */
  primaryLower: Float64Array;

  /** Inequality Jacobian over all variables. */
  inequalityRows: readonly (readonly number[])[];

  /** Inequalities at the iterate, none above 0. */
  inequalities: readonly number[];

  /** The variables the step moves, in order. */
  free: readonly number[];

  /** Receives the factor of the damped normal matrix. */
  lower: Float64Array;

  /** Workspace for the active rows. */
  ldl: IIncrementalLdlFactor;
}
