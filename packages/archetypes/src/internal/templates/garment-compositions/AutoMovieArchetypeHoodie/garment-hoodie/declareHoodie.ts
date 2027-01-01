import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHoodie } from "../../../../../templates/garments/AutoMovieArchetypeHoodie";
import type { AutoMovieArchetypeShirt } from "../../../../../templates/garments/AutoMovieArchetypeShirt";
import { hoodieStyle } from "./hoodieStyle";

export function declareHoodie(
  params: AutoMovieArchetypeHoodie.IParams<IAutoMovieGarmentDeclaration.Formula>,
  attachedWaist: boolean = false,
): readonly [
  AutoMovieArchetypeShirt.IDraft<IAutoMovieGarmentDeclaration.Formula>,
  AutoMovieArchetypeShirt.IStyle,
] {
  const cut: AutoMovieArchetypeHoodie.IParams<IAutoMovieGarmentDeclaration.Formula> = attachedWaist
    ? { ...params, hemBand: undefined, hemFabric: undefined }
    : params;
  const { kind: _kind, head: _head, hood: _hood, pocket: _pocket, strings: _strings, hoodUp: _up, slider: _slider, stations = [], ...shirt } = cut;
  return [{ ...shirt, stations }, hoodieStyle(cut, attachedWaist)];
}
