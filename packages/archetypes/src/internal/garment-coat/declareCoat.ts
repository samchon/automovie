import type {
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeCoat as Coat } from "../../models/garment/AutoMovieArchetypeCoat";
import { declareShirt } from "../garment-shirt/declareShirt";
import { coatStyle } from "./coatStyle";

export function declareCoat(
  location: IAutoMovieCompilerLocation | undefined,
  params: Coat.IParams,
  attachedWaist: boolean = false,
): IAutoMovieGarmentDeclaration {
  const { kind: _kind, collar: _collar, pocket: _pocket, zip: _zip, belt: _belt, slider: _slider, ...shirt } = params;
  return declareShirt(location, shirt, coatStyle(params, attachedWaist));
}
