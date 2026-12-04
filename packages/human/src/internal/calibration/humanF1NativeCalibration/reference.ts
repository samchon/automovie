import type { IAutoMovieHumanF1, IAutoMovieViewPart } from "@automovie/interface";
import "../../../generation/AutoMovieHumanF1NativeSites";

import { readReference } from "./readReference";
import type { IFields } from "./IFields";

export function reference(
  figure: IAutoMovieHumanF1.IAssembly,
  originals: ReadonlyMap<string, IAutoMovieViewPart>,
): IFields {
  return readReference(figure, originals).fields;
}
