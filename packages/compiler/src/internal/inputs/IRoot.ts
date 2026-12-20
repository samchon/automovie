import type { IAutoMovieCompilerLocation, IAutoMovieCompilerOwner } from "@automovie/interface";

import type { IMember } from "./IMember";

export interface IRoot {
  readonly node: IMember;
  readonly children: readonly IMember[];
  readonly locations: WeakMap<object, IAutoMovieCompilerLocation>;
  readonly scopes: WeakMap<object, readonly IAutoMovieCompilerOwner[]>;
  readonly positions: string;
  readonly bytes: number;
}
