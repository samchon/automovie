import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerMotion,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerStaging,
} from "@automovie/interface";

import type { AutoMovieCompiler } from "../../AutoMovieCompiler";
import type { IDatabase } from "../records/IDatabase";

export interface IServices {
  model(
    registry: IAutoMovieCompilerRegistry,
  ): (
    request: IAutoMovieCompilerRequest,
  ) => IAutoMovieCompilerModel;
  environment(
    registry: IAutoMovieCompilerRegistry,
  ): (
    request: IAutoMovieCompilerRequest,
  ) => IAutoMovieCompilerEnvironment;
  motion(
    registry: IAutoMovieCompilerRegistry,
  ): (
    request: IAutoMovieCompilerRequest,
  ) => IAutoMovieCompilerMotion;
  staging(
    registry: IAutoMovieCompilerRegistry,
    session: {
      readonly database: Pick<IDatabase, "seen" | "inputsOf" | "adopt">;
      readonly identity: AutoMovieCompiler.IProps["identity"];
    },
  ): (request: IAutoMovieCompilerRequest) => IAutoMovieCompilerStaging;
  film(
    registry: IAutoMovieCompilerRegistry,
  ): (
    request: IAutoMovieCompilerRequest,
  ) => IAutoMovieCompilerFilm;
}
