import type { IAutoMovieCompilerLocation } from "../../compiler";
import type { IAutoMovieEnvironmentAnchor } from "../../environment";

/** Environment anchor used as a sweep origin. No body is excluded. */
export interface IAutoMovieShotAnchor {
  readonly type: "anchor";
  readonly location?: IAutoMovieCompilerLocation;
  readonly anchor: IAutoMovieEnvironmentAnchor["path"];
}
