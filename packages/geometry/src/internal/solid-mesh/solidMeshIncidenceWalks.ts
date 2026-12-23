import type {
  AutoMovieVector2Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidMeshConstraints,
} from "@automovie/interface";

import type { ISolidMeshIncidenceState } from "./ISolidMeshIncidenceState";
import { solidMeshIncidencePrepare } from "./solidMeshIncidencePrepare";
import type { IAutoMovieSolidMeshIncidence } from "../../geometry/solid/IAutoMovieSolidMeshIncidence";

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
