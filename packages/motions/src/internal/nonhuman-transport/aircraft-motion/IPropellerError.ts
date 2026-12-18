import type {
  IAutoMovieConstraintError,
  IAutoMovieErrorRange,
} from "@automovie/interface";

/** A missing or incompatible propeller link. */
export interface IPropellerError extends IAutoMovieConstraintError {
  /** The origin of the refusal. */
  readonly cause: "propellerBinding";

  /** The binding field whose input or measured alignment failed. */
  readonly axis: "propeller";

  /** The allowable axis error, when the link otherwise admits rotation. */
  readonly feasible: IAutoMovieErrorRange | null;
}
