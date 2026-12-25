import type { IAutoMovieModelProducts } from "@automovie/interface";

import { compose } from "../rigid-transforms/transform/compose";
import type { IModelPlacement } from "./IModelPlacement";
import { restExtent } from "./restExtent";

export function placementExtent(
  placed: Iterable<IModelPlacement>,
): IAutoMovieModelProducts.IExtent {
  const rows = [];
  for (const part of placed)
    for (const form of part.forms)
      rows.push({ geometry: form.geometry, transform: compose(part.frame, form.frame) });
  return restExtent(rows);
}
