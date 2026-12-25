import type {
  AutoMovieVector2Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieSolidMeshConstraints } from "../../geometry/solid/IAutoMovieSolidMeshConstraints";
import type { IAutoMovieSolidMeshIncidence } from "../../geometry/solid/IAutoMovieSolidMeshIncidence";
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
