import type { IAutoMovieCompilerOwner } from "@automovie/interface";

import type { DeclarationKinds } from "./DeclarationKinds";

/** Name one root as a text that no other root gives, except one of a kind that shares its ids. */
export function rootKey(
  kinds: DeclarationKinds,
  { type, id }: IAutoMovieCompilerOwner,
): string {
  const kind: string = kinds.get(type)?.space ?? type;
  return `${kind.length}:${kind}:${id}`;
}
