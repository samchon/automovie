import type { IAutoMovieCompilerLocation, IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCoat } from "../../../../../templates/garments/AutoMovieArchetypeCoat";
import { AutoMovieArchetypeShirt } from "../../../../../templates/garments/AutoMovieArchetypeShirt";
import { declareCoat } from "./declareCoat";

export function declareCoatDraft(
  location: IAutoMovieCompilerLocation | undefined,
  params: AutoMovieArchetypeCoat.IParams<IAutoMovieGarmentDeclaration.Formula>,
): IAutoMovieGarmentDeclaration {
  const [cut, style] = declareCoat(params);
  return AutoMovieArchetypeShirt.draft(location, cut, style);
}
