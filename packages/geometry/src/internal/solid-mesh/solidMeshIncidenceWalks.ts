import type {
  AutoMovieVector2Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidMeshConstraints,
  IAutoMovieSolidMeshIncidence,
} from "@automovie/interface";

import type { ISolidMeshIncidenceState } from "./ISolidMeshIncidenceState";
import { solidMeshIncidencePrepare } from "./solidMeshIncidencePrepare";

export function solidMeshIncidenceWalks(
  vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
  segments: readonly IAutoMovieSolidMeshConstraints.ISegment[],
  period?: number,
): IAutoMovieResult<IAutoMovieSolidMeshIncidence.IWalk[], IAutoMovieGeometryError, null> {
  const state: IAutoMovieResult<ISolidMeshIncidenceState, IAutoMovieGeometryError, null> =
    solidMeshIncidencePrepare(vertices, segments, period);
  if (!state.success) return state;
  return { success: true, value: state.value.walks };
}
