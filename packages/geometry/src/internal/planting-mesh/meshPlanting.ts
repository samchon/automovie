import type {
  IAutoMovieGeometryError,
  IAutoMovieMeshPlanting,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareMeshPlanting } from "./prepareMeshPlanting";

/** Build one level of a grown plant: a mesh of its wood and one of its leaves. */
export function meshPlanting(
  props: IAutoMovieMeshPlanting.IProps,
): IAutoMovieResult<IAutoMovieMeshPlanting.IResult, IAutoMovieGeometryError, null> {
  const prepared = prepareMeshPlanting(props);
  if (!prepared.success) return prepared;
  const { plan, buildWood, buildLeaves } = prepared.value;
  const wood = buildWood();
  if (!wood.success) return wood;
  return {
    success: true,
    value: { plan, wood: wood.value, leaves: buildLeaves() },
  };
}
