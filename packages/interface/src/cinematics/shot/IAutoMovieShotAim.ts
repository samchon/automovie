import type { IAutoMovieCompilerLocation } from "../../compiler";
import type { IAutoMovieVector3 } from "../../geometry";
import type { IAutoMovieShotFixed } from "./IAutoMovieShotFixed";
import type { IAutoMovieShotPath } from "./IAutoMovieShotPath";
import type { IAutoMovieShotTarget } from "./IAutoMovieShotTarget";

/** Target tracking. Blender a9adc6870907 constraint.cc:1310–1348,4548–4629. */
export interface IAutoMovieShotAim {
  readonly type: "aim";
  readonly location?: IAutoMovieCompilerLocation;
  readonly origin: IAutoMovieShotFixed | IAutoMovieShotPath;
  readonly target: IAutoMovieShotTarget;
  /** Origin-local unit direction to align with the target. */
  readonly track: IAutoMovieVector3;
  /** World up guide. Null requests the shortest turn from the origin frame. */
  readonly up: IAutoMovieVector3 | null;
}
