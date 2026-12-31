import type { IAutoMovieCompilerLocation, IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCoat } from "../../../../../templates/garments/AutoMovieArchetypeCoat";
import { declareShirt } from "../../AutoMovieArchetypeShirt/garment-shirt/declareShirt";
import { declareCoat } from "./declareCoat";

export function declareCoatDraft(
  location: IAutoMovieCompilerLocation | undefined,
  params: AutoMovieArchetypeCoat.IParams<IAutoMovieGarmentDeclaration.Formula>,
): IAutoMovieGarmentDeclaration {
  return declareShirt(location, ...declareCoat(params));
}
