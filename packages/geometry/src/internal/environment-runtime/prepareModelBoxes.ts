import type {
  IAutoMovieModelPart,
  IAutoMovieModelProducts,
} from "@automovie/interface";

import { restExtent } from "../model-runtime/restExtent";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IModelBoxes } from "./IModelBoxes";
import { aroundBoxes } from "./aroundBoxes";

/** Measure the parts of the models of one layout, each at the first question for it. */
export function prepareModelBoxes(): IModelBoxes {
  type Extent = IAutoMovieModelProducts.IExtent;
  const parts: Map<IAutoMovieModelPart, Extent> = new Map();
  const models: Map<IEnvironmentInput.IModel, Extent> = new Map();
  const boxOf = (part: IAutoMovieModelPart): Extent => {
    let known: Extent | undefined = parts.get(part);
    if (!known) parts.set(part, known = restExtent([part]));
    return known;
  };
  return {
    boxOf,
    extent: (model) => {
      let known: Extent | undefined = models.get(model);
      if (!known)
        models.set(model, known = aroundBoxes(model.scene.parts.map(boxOf)));
      return known;
    },
  };
}
