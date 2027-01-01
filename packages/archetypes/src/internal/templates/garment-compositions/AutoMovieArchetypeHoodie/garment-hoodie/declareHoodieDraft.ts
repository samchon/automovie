import type { IAutoMovieCompilerLocation, IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHoodie } from "../../../../../templates/garments/AutoMovieArchetypeHoodie";
import { AutoMovieArchetypeShirt } from "../../../../../templates/garments/AutoMovieArchetypeShirt";
import { declareHoodie } from "./declareHoodie";

export function declareHoodieDraft(
  location: IAutoMovieCompilerLocation | undefined,
  params: AutoMovieArchetypeHoodie.IParams<IAutoMovieGarmentDeclaration.Formula>,
): IAutoMovieGarmentDeclaration {
  const [cut, style] = declareHoodie(params);
  return AutoMovieArchetypeShirt.draft(location, cut, style);
}
