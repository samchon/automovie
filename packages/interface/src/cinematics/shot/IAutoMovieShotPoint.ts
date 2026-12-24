import type { IAutoMovieCompilerLocation } from "../../compiler";
import type { IAutoMovieVector3 } from "../../geometry";

/** A fixed camera target in world metres. */
export interface IAutoMovieShotPoint {
  readonly type: "point";
  readonly location?: IAutoMovieCompilerLocation;
  readonly point: IAutoMovieVector3;
}
