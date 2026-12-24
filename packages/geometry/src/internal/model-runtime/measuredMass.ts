import type {
  IAutoMovieModelMassRate,
  IAutoMovieModelProducts,
} from "@automovie/interface";

import { identity } from "../rigid-transforms/transform/identity";
import type { IModelPlacement } from "./IModelPlacement";
import { placementExtent } from "./placementExtent";
import { sheetArea } from "./sheetArea";

/** Mass of a part weighed by its own length or area. */
export function measuredMass(
  rate: IAutoMovieModelMassRate,
  part: IModelPlacement,
): number {
  if ("squareMetre" in rate)
    return rate.squareMetre *
    sheetArea(part.forms, rate.across);
  const { min, max }: IAutoMovieModelProducts.IExtent = placementExtent([
    { ...part, frame: identity() },
  ]);
  return rate.metre * (max[rate.along] - min[rate.along]);
}
