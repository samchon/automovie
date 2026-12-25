import type {
  AutoMovieVector2Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieSolidMeshConstraints } from "../../geometry/solid/IAutoMovieSolidMeshConstraints";
import type { IAutoMovieSolidMeshPlan } from "../../geometry/solid/IAutoMovieSolidMeshPlan";
import * as AutoMovieGeometrySolidMeshOperations from "../../operations/AutoMovieGeometrySolidMeshOperations";
import type { ISolidMeshProbeIndex } from "../solid-chart-mesh/ISolidMeshProbeIndex";
import { prepareSolidMeshProbeIndex } from "../solid-chart-mesh/prepareSolidMeshProbeIndex";
import type { ISolidMeshPlanComponent } from "./ISolidMeshPlanComponent";
import type { ISolidMeshPlanSortedVertices } from "./ISolidMeshPlanSortedVertices";
import { solidMeshIncidenceInsert } from "./solidMeshIncidenceInsert";
import { solidMeshPlanBridge } from "./solidMeshPlanBridge";
import { solidMeshPlanClassify } from "./solidMeshPlanClassify";
import { solidMeshPlanProbeInsert } from "./solidMeshPlanProbeInsert";
import { solidMeshPlanRefused } from "./solidMeshPlanRefused";
import { solidMeshPlanSortVertices } from "./solidMeshPlanSortVertices";

type ISolidMeshIncidenceState = AutoMovieGeometrySolidMeshOperations.ISolidMeshIncidenceState;
const solidMeshIncidencePrepare = AutoMovieGeometrySolidMeshOperations.solidMeshIncidencePrepare;

/**
 * Bridge kept holes until every kept boundary component is an outer walk.
 *
 * Appends each visibility bridge to `edges`. A bridge adds one edge and changes
 * only the walks through it, so incidence and the probe index take it in place
 * of a full read; a case either update leaves open is read in full. Every walk
 * is still classified against all edges after each bridge.
 */
export function solidMeshPlanJoin(
  vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
  edges: IAutoMovieSolidMeshConstraints.ISegment[],
  keeps: (u: number, v: number) => boolean,
  period: number | undefined,
  occupied: ReadonlySet<string> | undefined,
  scale: number,
): IAutoMovieResult<ISolidMeshPlanComponent[], IAutoMovieSolidMeshPlan.IError, null> {
  const prepared: IAutoMovieResult<ISolidMeshIncidenceState, IAutoMovieGeometryError, null> =
    solidMeshIncidencePrepare(vertices, edges, period);
  if (!prepared.success) return solidMeshPlanRefused(prepared);
  let state: ISolidMeshIncidenceState = prepared.value;
  let index: ISolidMeshProbeIndex | undefined =
    edges.length >= 16
      ? (prepareSolidMeshProbeIndex(vertices, edges) ?? undefined)
      : undefined;
  const initial: IAutoMovieResult<ISolidMeshPlanComponent[], IAutoMovieGeometryError, null> =
    solidMeshPlanClassify(vertices, edges, state.walks, keeps, period, index);
  if (!initial.success) return solidMeshPlanRefused(initial);
  let current: ISolidMeshPlanComponent[] = initial.value;
  // Undefined until a bridge first scans vertices along `u`.
  let order: ISolidMeshPlanSortedVertices | null | undefined;
  while (
    current.some(
      (component: ISolidMeshPlanComponent): boolean => !component.outer,
    )
  ) {
    const selected: number = current.findIndex(
      (component: ISolidMeshPlanComponent): boolean => !component.outer,
    );
    const scans: boolean = index !== undefined && vertices.size >= 16;
    if (scans && order === undefined)
      order = solidMeshPlanSortVertices(vertices);
    const joined: IAutoMovieResult<IAutoMovieSolidMeshConstraints.ISegment, IAutoMovieGeometryError, null> =
      solidMeshPlanBridge(
        vertices,
        edges,
        current,
        selected,
        keeps,
        period,
        occupied,
        scale,
        index,
        scans ? (order ?? undefined) : undefined,
      );
    if (!joined.success) return solidMeshPlanRefused(joined);
    const bridge: IAutoMovieSolidMeshConstraints.ISegment = joined.value;
    edges.push(bridge);
    const inserted: ISolidMeshIncidenceState | null = solidMeshIncidenceInsert(
      vertices,
      state,
      bridge,
      period,
    );
    if (inserted !== null) state = inserted;
    else {
      const read: IAutoMovieResult<ISolidMeshIncidenceState, IAutoMovieGeometryError, null> =
        solidMeshIncidencePrepare(vertices, edges, period);
      if (!read.success) return solidMeshPlanRefused(read);
      state = read.value;
    }
    index =
      edges.length < 16
        ? undefined
        : ((index === undefined
            ? null
            : solidMeshPlanProbeInsert(vertices, index, bridge)) ??
          prepareSolidMeshProbeIndex(vertices, edges) ??
          undefined);
    const next: IAutoMovieResult<ISolidMeshPlanComponent[], IAutoMovieGeometryError, null> =
      solidMeshPlanClassify(vertices, edges, state.walks, keeps, period, index);
    if (!next.success) return solidMeshPlanRefused(next);
    if (next.value.length >= current.length)
      return solidMeshPlanRefused(
        "visibility bridge did not merge kept boundary components",
      );
    current = next.value;
  }
  return { success: true, value: current };
}
