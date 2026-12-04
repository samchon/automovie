import type { IAutoMovieHumanF1, IAutoMovieHumanF1NativeLaw, IAutoMovieViewPart } from "@automovie/interface";

import { prepare } from "./prepare";

export function tapeFamilies(
  fields: IAutoMovieHumanF1NativeLaw.ITapeFields,
  original: IAutoMovieHumanF1.IAssembly,
  originals: ReadonlyMap<string, IAutoMovieViewPart>,
): IAutoMovieHumanF1NativeLaw.ITapeFamilies {
  return prepare(original, originals).tapeFamilies(fields);
}
