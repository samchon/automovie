import type { AutoMovieArchetypeHoodie as Hoodie } from "../../models/garment/AutoMovieArchetypeHoodie";
import type { AutoMovieArchetypeShirt as Shirt } from "../../models/garment/AutoMovieArchetypeShirt";
import { hoodieStyle } from "./hoodieStyle";

export function declareHoodie(
  params: Hoodie.IParams,
  attachedWaist: boolean = false,
): readonly [Shirt.IDraft, Shirt.IStyle] {
  const cut: Hoodie.IParams = attachedWaist
    ? { ...params, hemBand: undefined, hemFabric: undefined }
    : params;
  const { kind: _kind, head: _head, hood: _hood, pocket: _pocket, strings: _strings, hoodUp: _up, slider: _slider, stations = [], ...shirt } = cut;
  return [{ ...shirt, stations }, hoodieStyle(cut, attachedWaist)];
}
