import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometrySolidMeshWrite } from "../../geometry/solid/AutoMovieGeometrySolidMeshWrite";
import type { IAutoMovieSolidMesh } from "../../geometry/solid/IAutoMovieSolidMesh";
import type { IConstructionSplitRealizeChildRailPublication } from "./IConstructionSplitRealizeChildRailPublication";
import type { ISplitRailVertices } from "./ISplitRailVertices";

/** Sample and publish one rail inside its enclosing split transaction. */
export function prepareSplitRailVertices(
  mesh: IAutoMovieSolidMesh.IMesh,
  child: IConstructionSplitRealizeChildRailPublication,
  surface: Parameters<typeof AutoMovieGeometrySolidMeshWrite.owner>[1],
  turn: number,
): IAutoMovieResult<ISplitRailVertices, IAutoMovieGeometryError, null> {
  const owner = AutoMovieGeometrySolidMeshWrite.owner(mesh, surface);
  const indices: number[] = [];
  const chart: ISplitRailVertices["chart"] = [];
  const phases = child.band.childPhases;
  for (const phase of phases) {
    const station = child.rail.at(phase);
    if (!station.success) return station;
    const point = surface.jet(station.value, phase);
    if (!point.success) return point;
    chart.push([station.value, phase]);
    indices.push(
      AutoMovieGeometrySolidMeshWrite.vertex(
        mesh,
        point.value.p,
        owner,
        station.value,
        phase,
      ),
    );
  }
  const phase: number = phases[0]! +
    Math.sign(phases.at(-1)! - phases[0]!) * turn;
  const closing = child.rail.at(phase);
  if (!closing.success) return closing;
  return {
    ...closing,
    value: { indices, chart, closing: [closing.value, phase] },
  };
}
