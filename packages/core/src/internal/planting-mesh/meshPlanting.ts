import type {
  IAutoMovieGeometryError,
  IAutoMovieMeshPlanting,
  IAutoMovieResult,
} from "@automovie/interface";

import { meshPlantingLeaves } from "./meshPlantingLeaves";
import { meshPlantingWood } from "./meshPlantingWood";
import { preparePlantingMesh } from "./preparePlantingMesh";

/** Build one level of a grown plant: a mesh of its wood and one of its leaves. */
export function meshPlanting(
  props: IAutoMovieMeshPlanting.IProps,
): IAutoMovieResult<IAutoMovieMeshPlanting.IResult, IAutoMovieGeometryError, null> {
  const prepared = preparePlantingMesh(props);
  if (!prepared.success) return prepared;
  const { plan, limbs, kept, leaf } = prepared.value;
  const wood = meshPlantingWood(limbs, plan.wood);
  if (!wood.success) return wood;
  return {
    success: true,
    value: { plan, wood: wood.value, leaves: meshPlantingLeaves(kept, leaf) },
  };
}
