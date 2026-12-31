import type { IAutoMovieCompilerLocation, IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHoodie } from "../../../../../templates/garments/AutoMovieArchetypeHoodie";
import { declareShirt } from "../../AutoMovieArchetypeShirt/garment-shirt/declareShirt";
import { declareHoodie } from "./declareHoodie";

export function declareHoodieDraft(
  location: IAutoMovieCompilerLocation | undefined,
  params: AutoMovieArchetypeHoodie.IParams<IAutoMovieGarmentDeclaration.Formula>,
): IAutoMovieGarmentDeclaration {
  return declareShirt(location, ...declareHoodie(params));
}
