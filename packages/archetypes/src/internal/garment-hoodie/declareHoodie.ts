import type {
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeHoodie as Hoodie } from "../../models/garment/AutoMovieArchetypeHoodie";
import { declareShirt } from "../garment-shirt/declareShirt";
import { hoodieStyle } from "./hoodieStyle";

export function declareHoodie(
  location: IAutoMovieCompilerLocation | undefined,
  params: Hoodie.IParams,
  attachedWaist: boolean = false,
): IAutoMovieGarmentDeclaration {
  const { kind: _kind, head: _head, hood: _hood, pocket: _pocket, strings: _strings, hoodUp: _up, slider: _slider, stations = [], ...shirt } = params;
  return declareShirt(
    location,
    { ...shirt, stations },
    hoodieStyle(params, attachedWaist),
  );
}
