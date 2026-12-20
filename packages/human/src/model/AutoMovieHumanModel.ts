import type {
  IAutoMovieCompilerModel,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
} from "@automovie/interface";

import { installHumanModel } from "../internal/model/installHumanModel";

/** Human projections installed by the model family in the shared database. */
export namespace AutoMovieHumanModel {
  export function install(
    registry: IAutoMovieCompilerRegistry,
  ): (request: IAutoMovieCompilerRequest) => IAutoMovieCompilerModel {
    return installHumanModel(registry);
  }
}
