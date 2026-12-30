import type { AutoMovieArchetypeCoat as Coat } from "../../models/garment/AutoMovieArchetypeCoat";
import type { AutoMovieArchetypeShirt as Shirt } from "../../models/garment/AutoMovieArchetypeShirt";
import { coatStyle } from "./coatStyle";

export function declareCoat(
  params: Coat.IParams,
  attachedWaist: boolean = false,
): readonly [Shirt.IDraft, Shirt.IStyle] {
  const cut: Coat.IParams = attachedWaist
    ? { ...params, hemBand: undefined, hemFabric: undefined }
    : params;
  const { kind: _kind, collar: _collar, pocket: _pocket, zip: _zip, belt: _belt, slider: _slider, ...shirt } = cut;
  return [shirt, coatStyle(cut, attachedWaist)];
}
