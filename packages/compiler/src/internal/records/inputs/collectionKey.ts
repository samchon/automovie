import type {
  IAutoMovieCompilerOwner,
  IAutoMovieDeclaration,
} from "@automovie/interface";

/** Name one collection as a text that no other kind and scope gives. */
export function collectionKey(
  type: IAutoMovieDeclaration["type"],
  scope: readonly IAutoMovieCompilerOwner[] = [],
): string {
  let key: string = `${type.length}:${type}`;
  for (const owner of scope)
    key += `|${owner.type.length}:${owner.type}:${owner.id.length}:${owner.id}`;
  return key;
}
