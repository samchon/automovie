import type { IAutoMovieCompilerOwner } from "@automovie/interface";

/** Query key selecting one `"part-model"` declaration by id and optional scope. */
export interface IPartModelKey {
  readonly id: string;
  readonly scope?: readonly IAutoMovieCompilerOwner[];
}
