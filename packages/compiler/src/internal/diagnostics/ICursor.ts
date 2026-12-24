import type {
  IAutoMovieCompilerLocation,
  IAutoMovieCompilerOwner,
} from "@automovie/interface";

import type { IRoot } from "../records/inputs/IRoot";

export interface ICursor {
  readonly root?: Pick<IRoot, "locations" | "scopes">;
  readonly data: unknown;
  readonly scope: readonly IAutoMovieCompilerOwner[];
  readonly sources: readonly IAutoMovieCompilerLocation[];
  readonly segments: readonly (string | number)[];
  readonly iterations: readonly number[];
}
