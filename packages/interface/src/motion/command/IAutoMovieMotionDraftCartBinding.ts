import type { IAutoMovieCompilerReference } from "../../compiler";

/**
 * A cart coupled to the leader's posed hitch.
 *
 * @todo Waits for the engine's one evaluator with typed inputs, outputs and
 *   declared dependencies. Then ordinary channels of that evaluator replace
 *   this type.
 */
export interface IAutoMovieMotionDraftCartBinding {
  /** The input category. */
  readonly type: "draftCart";

  /** Name in the binding environment. */
  readonly name: string;

  /** Resolve the cart's links, wheels and drawbar as one towed model. */
  readonly model: IAutoMovieCompilerReference<"model" | "supplied-model">;
  /** Material site on the moving leader, evaluated on its film clock. */
  readonly site: string;
}
