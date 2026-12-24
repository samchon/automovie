import type { IAutoMovieCompilerReference } from "../../compiler";
import type { IAutoMovieMotionGroundSource } from "../IAutoMovieMotionGroundSource";
import type { IAutoMovieMotionLegged } from "../entity/legged/IAutoMovieMotionLegged";

/**
 * A legged model and the layer beneath its feet.
 *
 * @todo Waits for the engine's one evaluator with typed inputs, outputs and
 *   declared dependencies. Then ordinary channels of that evaluator replace
 *   this type.
 */
export interface IAutoMovieMotionLeggedSupportBinding {
  /** The input category. */
  readonly type: "leggedSupport";

  /** Name in the binding environment. */
  readonly name: string;

  readonly model: IAutoMovieCompilerReference<"model" | "supplied-model">;
  /** Omit for unsupported motion. A contact requiring terrain then refuses. */
  readonly ground?: IAutoMovieMotionGroundSource;
  /** Omit for no additional neck, tail or lean requests. */
  readonly posture?: Pick<
    IAutoMovieMotionLegged.IMove<string, string, string, string>,
    "neck" | "tail" | "lean"
  >;
}
