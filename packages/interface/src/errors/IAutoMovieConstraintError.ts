import type { AutoMovieViolationKind } from "../validation/AutoMovieViolationKind";
import type { IAutoMovieErrorBase } from "./IAutoMovieErrorBase";

/** An authored value that breaches an engine constraint. */
export interface IAutoMovieConstraintError
  extends IAutoMovieErrorBase<"constraint", AutoMovieViolationKind> {
  /** Signed distance beyond the bound in the constrained quantity's units. */
  readonly overshoot?: number;

  /** Refinement-graph node where the authored constraint was checked. */
  readonly node?: string;
}
