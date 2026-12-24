import type { IAutoMovieDeclaration } from "@automovie/interface";

import type { IDeclarationKey } from "./IDeclarationKey";

/** Whether a key names a declaration of a type. */
export function isKeyOf<Target extends IAutoMovieDeclaration["type"]>(
  key: IDeclarationKey,
  target: Target,
): key is IDeclarationKey<Target> {
  return key.target === target;
}
