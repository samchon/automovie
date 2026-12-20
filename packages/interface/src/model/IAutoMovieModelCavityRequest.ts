import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieCompiledModelCavity } from "./IAutoMovieCompiledModelCavity";
import type { IAutoMovieModelReader } from "./IAutoMovieModelReader";

/** Evaluate a cavity and its optional transfer in model metres. */
export interface IAutoMovieModelCavityRequest {
  readonly type: "cavity";
  readonly state: IAutoMovieModelReader.IState;
  readonly id: string;
  readonly load: IAutoMovieCompiledModelCavity.ILoad;
  readonly transfer: IAutoMovieVector3 | null;
}
