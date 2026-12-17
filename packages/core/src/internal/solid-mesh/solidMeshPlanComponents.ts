import type {
  AutoMovieVector2Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidMeshConstraints,
  IAutoMovieSolidMeshIncidence,
} from "@automovie/interface";

import type { ISolidMeshProbeIndex } from "../solid-chart-mesh/ISolidMeshProbeIndex";
import { prepareSolidMeshProbeIndex } from "../solid-chart-mesh/prepareSolidMeshProbeIndex";
import type { ISolidMeshPlanComponent } from "./ISolidMeshPlanComponent";
import { solidMeshIncidenceWalks } from "./solidMeshIncidenceWalks";
import { solidMeshPlanClassify } from "./solidMeshPlanClassify";

/**
 * Read the kept left boundary components.
 *
 * Exact ray parity tells finite outer walks from holes.
 */
export function solidMeshPlanComponents(
  vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
  edges: readonly IAutoMovieSolidMeshConstraints.ISegment[],
  keeps: (u: number, v: number) => boolean,
  period: number | undefined,
): IAutoMovieResult<ISolidMeshPlanComponent[], IAutoMovieGeometryError, null> {
  const walks: IAutoMovieResult<IAutoMovieSolidMeshIncidence.IWalk[], IAutoMovieGeometryError, null> =
    solidMeshIncidenceWalks(vertices, edges, period);
  if (!walks.success) return walks;
  const probeIndex: ISolidMeshProbeIndex | undefined =
    edges.length >= 16
      ? (prepareSolidMeshProbeIndex(vertices, edges) ?? undefined)
      : undefined;
  return solidMeshPlanClassify(
    vertices,
    edges,
    walks.value,
    keeps,
    period,
    probeIndex,
  );
}
