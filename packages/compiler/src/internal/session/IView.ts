import type { IAutoMovieCompilerRequest } from "@automovie/interface";

import type { IAutoMovieCompilerFamilies } from "../../session";

export interface IView
  extends IAutoMovieCompilerRequest, IAutoMovieCompilerFamilies {}
