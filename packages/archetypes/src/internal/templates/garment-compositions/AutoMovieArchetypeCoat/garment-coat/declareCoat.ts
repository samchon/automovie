import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCoat } from "../../../../../templates/garments/AutoMovieArchetypeCoat";
import type { AutoMovieArchetypeShirt } from "../../../../../templates/garments/AutoMovieArchetypeShirt";
import { coatStyle } from "./coatStyle";

export function declareCoat(
  params: AutoMovieArchetypeCoat.IParams<IAutoMovieGarmentDeclaration.Formula>,
  attachedWaist: boolean = false,
): readonly [
  AutoMovieArchetypeShirt.IDraft<IAutoMovieGarmentDeclaration.Formula>,
  AutoMovieArchetypeShirt.IStyle,
] {
  const cut: AutoMovieArchetypeCoat.IParams<IAutoMovieGarmentDeclaration.Formula> = attachedWaist
    ? { ...params, hemBand: undefined, hemFabric: undefined }
    : params;
  const { kind: _kind, collar: _collar, pocket: _pocket, zip: _zip, belt: _belt, slider: _slider, ...shirt } = cut;
  return [shirt, coatStyle(cut, attachedWaist)];
}
