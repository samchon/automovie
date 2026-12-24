import type {
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerSelection,
} from "@automovie/interface";

import type { IBinding } from "./IBinding";

export function findScope<T extends "shot" | "scene" | "performance" | "staging" | "environment" | IBinding.Subject>(
  context: IAutoMovieCompilerQueryContext,
  target: T,
  use: { readonly type: T | "reference"; readonly id: string; readonly scope?: readonly IAutoMovieCompilerOwner[] },
  owners: readonly IAutoMovieCompilerOwner[],
): IAutoMovieCompilerSelection<T> {
  if (use.type !== "reference" || use.scope)
    return { target, id: use.id, scope: use.scope ?? owners };
  for (let i: number = owners.length; i > 0; --i) {
    const scope: IAutoMovieCompilerOwner[] = owners.slice(0, i);
    if (context.member(target, use.id, scope))
      return { target, id: use.id, scope };
  }
  return { target, id: use.id, scope: [] };
}
