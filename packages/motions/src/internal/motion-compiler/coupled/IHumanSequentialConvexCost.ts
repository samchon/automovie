import type { IHumanSequentialConvexRow } from "./IHumanSequentialConvexRow";

/** A cost of a sequential convex problem. */
export type IHumanSequentialConvexCost =
  | IHumanSequentialConvexCost.IFunction
  | IHumanSequentialConvexCost.IError;
export namespace IHumanSequentialConvexCost {
  /** A scalar convexified by its own second derivatives (`CostFromFunc`). */
  export interface IFunction {
    type: "function";

    /** The cost's value at a point. */
    f: (x: readonly number[]) => number;

    /**
     * Whether it is convexified with its full Hessian (`full_hessian`); its
     * diagonal otherwise.
     */
    full: boolean;

    /**
     * The variables it reads (`vars_`); every variable when absent. Its
     * derivatives are taken in these alone.
     */
    variables?: readonly number[];
  }

  /** An error vector's summed squares (`CostFromErrFunc`, `SQUARED`). */
  export interface IError {
    type: "squared";

    /** The errors at a point. */
    g: (x: readonly number[]) => readonly number[];

    /** Each squared error's weight (`coeffs_`); one when absent. */
    weights?: readonly number[];

    /** The variables it reads (`vars_`); every variable when absent. */
    variables?: readonly number[];

    /**
     * Its errors linearised about a point in closed form (`dfdx_`); forward
     * differences of `g` when absent.
     */
    linearise?: (x: readonly number[]) => readonly IHumanSequentialConvexRow[];
  }
}
