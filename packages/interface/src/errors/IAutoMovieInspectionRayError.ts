import type { IAutoMovieErrorBase } from "./IAutoMovieErrorBase";

/** A posed ray snapshot could not admit its triangle population. */
export interface IAutoMovieInspectionRayError extends IAutoMovieErrorBase<
  "inspection",
  "ray-query"
> {
  /** Only an exceeded budget can be retried by raising the allowance. */
  readonly cause: "invalid-budget" | "over-budget";
}
