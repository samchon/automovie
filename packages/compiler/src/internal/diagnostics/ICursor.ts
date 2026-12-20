import type { IAutoMovieCompilerLocation, IAutoMovieCompilerOwner } from "@automovie/interface";

import type { IRoot } from "../inputs";

export interface ICursor {
  readonly root?: IRoot;
  readonly data: unknown;
  readonly scope: readonly IAutoMovieCompilerOwner[];
  readonly sources: readonly IAutoMovieCompilerLocation[];
  readonly segments: readonly (string | number)[];
  readonly iterations: readonly number[];
}
