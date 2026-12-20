import type { IAutoMovieCompilerLocation } from "@automovie/interface";

import type { IMember } from "./IMember";

export interface IRoot {
  readonly node: IMember;
  readonly children: readonly IMember[];
  readonly locations: WeakMap<object, IAutoMovieCompilerLocation>;
  readonly positions: string;
  readonly bytes: number;
}
