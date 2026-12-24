import type {
  IAutoMovieGeometryError,
  IAutoMovieMeshPlanting,
  IAutoMovieResult,
} from "@automovie/interface";

import { meshPlantingOrgan } from "./meshPlantingOrgan";
import { meshPlantingWood } from "./meshPlantingWood";
import { preparePlantingMesh } from "./preparePlantingMesh";

/** Build one level of a grown plant: a mesh of its wood and one of each organ. */
export function meshPlanting(
  props: IAutoMovieMeshPlanting.IProps,
): IAutoMovieResult<IAutoMovieMeshPlanting.IResult, IAutoMovieGeometryError, null> {
  const prepared = preparePlantingMesh(props);
  if (!prepared.success) return prepared;
  const { plan, limbs, kept } = prepared.value;
  const wood = meshPlantingWood(limbs, plan.parts[0]!);
  if (!wood.success) return wood;
  return {
    success: true,
    value: { plan, meshes: [wood.value, ...kept.map(meshPlantingOrgan)] },
  };
}
