import type { IAutoMovieErrorLocation } from "./IAutoMovieErrorLocation";

/** A sampled violation establishes failure at its witness. */
export interface IAutoMovieCompilerViolation {
  readonly type: "violation";

  /** Geometry examined at the witness. */
  readonly representation: "proxy" | "display" | "decoded";

  /** Observation with its time or point in the scene. */
  readonly witness: IAutoMovieErrorLocation;
}
