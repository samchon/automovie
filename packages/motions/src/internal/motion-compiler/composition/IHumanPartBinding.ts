import type {
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanOperand,
} from "@automovie/interface";

/** Only an active part can demand these inputs on its resolved clock. */
export interface IHumanPartBinding<
  Instant extends string,
> extends Pick<IAutoMovieMotionHumanBinding, "parts" | "contexts" | "ends"> {
  readonly operands?: readonly IAutoMovieMotionHumanOperand<Instant>[];
}
