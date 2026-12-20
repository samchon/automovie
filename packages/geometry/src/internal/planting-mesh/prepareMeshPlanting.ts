import type {
  IAutoMovieGeometryError,
  IAutoMovieMeshPlanting,
  IAutoMovieResult,
} from "@automovie/interface";

import { meshPlantingLeaves } from "./meshPlantingLeaves";
import { meshPlantingWood } from "./meshPlantingWood";
import { preparePlantingMesh } from "./preparePlantingMesh";

/**
 * Count one level of a grown plant and leave its two meshes to be built apart,
 * so an edit builds only the part it changes, as `generator` of ProcThreeTree
 * does with its own parts (68fe2ed, `editor/generate.js`).
 */
export function prepareMeshPlanting(
  props: IAutoMovieMeshPlanting.IProps,
): IAutoMovieResult<IAutoMovieMeshPlanting.IPrepared, IAutoMovieGeometryError, null> {
  const prepared = preparePlantingMesh(props);
  if (!prepared.success) return prepared;
  const { plan, limbs, kept, leaf } = prepared.value;
  return {
    success: true,
    value: {
      plan,
      buildWood: () => meshPlantingWood(limbs, plan.wood),
      buildLeaves: () => meshPlantingLeaves(kept, leaf),
    },
  };
}
