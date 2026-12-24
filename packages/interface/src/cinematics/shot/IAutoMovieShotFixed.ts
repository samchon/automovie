import type { IAutoMovieCompilerLocation } from "../../compiler";
import type { IAutoMovieEnvironmentAnchor } from "../../environment";
import type { IAutoMovieRigidTransform } from "../../geometry";

/** Parent-relative camera. Blender a9adc6870907 constraint.cc:1328–1364. */
export interface IAutoMovieShotFixed {
  readonly type: "fixed";
  readonly location?: IAutoMovieCompilerLocation;
  /** Literal environment path. Omit to use the world frame. */
  readonly anchor?: IAutoMovieEnvironmentAnchor["path"];
  /** Camera to anchor frame in metres. */
  readonly frame: IAutoMovieRigidTransform;
}
