import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
} from "@automovie/interface";

import type { IAutoMovieCompilerFamilies } from "../../session";
import type { IServiceHost } from "./IServiceHost";

/** Who registers the queries of each family once in a session, and binds them to a request. */
export type IServices = {
  readonly [Name in keyof IAutoMovieCompilerFamilies]: (
    registry: IAutoMovieCompilerRegistry,
    host: IServiceHost,
  ) => (
    request: IAutoMovieCompilerRequest,
  ) => IAutoMovieCompilerFamilies[Name];
};
