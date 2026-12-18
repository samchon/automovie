import type { IAutoMovieConstraintError } from "@automovie/interface";

/** A missing or incompatible rotor link. */
export interface IRotorBindingError extends IAutoMovieConstraintError {
  /** The origin of the refusal. */
  readonly cause: "rotorBinding";

  /** The authored blade channel. */
  readonly axis: "rotor";
}
