import type {
  IAutoMovieMesh,
  IAutoMoviePlantingState,
} from "@automovie/interface";

import { PLANTING_BLADE } from "./PLANTING_BLADE";

/** The mesh that every leaf of a plant is drawn and measured with. */
export function plantingLeaf(
  plant: { leaf?: IAutoMoviePlantingState["leaf"] | undefined },
): IAutoMovieMesh {
  return plant.leaf ?? PLANTING_BLADE;
}
