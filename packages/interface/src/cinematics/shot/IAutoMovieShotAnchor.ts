import type { IAutoMovieCompilerLocation } from "../../compiler";

/** Environment anchor used as a sweep origin. No body is excluded. */
export interface IAutoMovieShotAnchor {
  readonly type: "anchor";
  readonly location: IAutoMovieCompilerLocation;
  readonly anchor: string;
}
