import type { IAutoMovieCompilerOwner } from "@automovie/interface";

import type { IPartGiven } from "./IPartGiven";

/** One `"part-model"` declaration, by its id in a scope. */
export interface IPartModelKey {
  readonly id: string;
  readonly scope?: readonly IAutoMovieCompilerOwner[];

  /** What an occurrence gives to it. Absent, it stands as it is declared. */
  readonly given?: IPartGiven;

  /** An enclosing assembly can provide a total for this model's open shares. */
  readonly reference?: true;
}
