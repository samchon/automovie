import type { IAutoMovieHumanF1, IAutoMovieHumanF1NativeLaw, IAutoMovieViewPart } from "@automovie/interface";

import { prepare } from "./prepare";

export function apply(
  fields: IAutoMovieHumanF1NativeLaw.IFields,
  original: IAutoMovieHumanF1.IAssembly,
  bone: IAutoMovieHumanF1.IAssembly,
  originals: ReadonlyMap<string, IAutoMovieViewPart>,
): IAutoMovieHumanF1.IAssembly {
  return prepare(original, originals).apply(fields, bone);
}
