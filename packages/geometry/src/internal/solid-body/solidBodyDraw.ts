import type { IAutoMovieResult } from "@automovie/interface";

import type { IAutoMovieSolidBody } from "../../geometry/solid/IAutoMovieSolidBody";
import type { IAutoMovieSolidCycle } from "../../geometry/solid/IAutoMovieSolidCycle";
import type { IAutoMovieSolidMesh } from "../../geometry/solid/IAutoMovieSolidMesh";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import type { ISolidGridReadings } from "../solid-chart-mesh/ISolidGridReadings";
import type { IRealizationFamilyProfile } from "../solid-construction/IRealizationFamilyProfile";
import type { IRealizationProfiler } from "../solid-construction/IRealizationProfiler";
import type { ISolidMeshAppendCursor } from "../solid-mesh/ISolidMeshAppendCursor";
import { solidMeshFace } from "../solid-mesh/solidMeshFace";

export function solidBodyDraw(
  body: IAutoMovieSolidBody.IBody,
  profiler?: IRealizationProfiler,
  readings?: ReadonlyMap<IAutoMovieSolidSurface, ISolidGridReadings>,
  appendOnly: boolean = false,
): IAutoMovieResult<IAutoMovieSolidMesh.IOpen[][], IAutoMovieSolidMesh.IDrawError> {
  const open: IAutoMovieSolidMesh.IOpen[][] = [];
  // Public callers may edit earlier triangles between surface reads.
  const cursor: ISolidMeshAppendCursor | undefined = appendOnly
    ? { largest: -1, offset: 0, occupied: new Set(), directed: new Map() }
    : undefined;
  if (cursor !== undefined)
    for (const face of body.faces) {
      for (const cycle of face.cycles)
        for (const id of cycle.vertices)
          if (id > cursor.largest) cursor.largest = id;
      if (face.meshLoops !== undefined)
        for (const loop of face.meshLoops)
          for (const id of loop.vertices)
            if (id > cursor.largest) cursor.largest = id;
    }
  const errors: IAutoMovieSolidMesh.IDrawError[] = [];
  for (const f of body.faces) {
    const verticesBefore: number =
      profiler === undefined ? 0 : body.mesh.positions.length / 3;
    const trianglesBefore: number =
      profiler === undefined ? 0 : body.mesh.indices.length / 3;
    const faceInput: IAutoMovieSolidMesh.IFace = {
      surface: f.surface,
      stations: f.stations,
      phases: f.phases,
      domainLoops: f.meshLoops,
      loops: f.cycles.map(
        (c: IAutoMovieSolidCycle.ICycle): IAutoMovieSolidMesh.ILoop => ({
          kind: c.kind,
          vertices: c.vertices,
          chart: c.chart,
        }),
      ),
      inverted: f.inverted,
    };
    const sampled: ISolidGridReadings | undefined = readings?.get(f.surface);
    const result: ReturnType<typeof solidMeshFace> =
      profiler === undefined
        ? solidMeshFace(body.mesh, faceInput, undefined, sampled, cursor)
        : profiler.measure(
            "mesh.draw",
            f.surface.name,
            "face",
            (): ReturnType<typeof solidMeshFace> =>
              solidMeshFace(body.mesh, faceInput, profiler, sampled, cursor),
          );
    if (profiler !== undefined) {
      profiler.record.counters.meshFacesDrawn += 1;
      const entry: IRealizationFamilyProfile = profiler.family(f.surface.name);
      entry.cycles = f.cycles.length;
      if (entry.stationsIn === 0) entry.stationsIn = f.stations.length;
      if (entry.stationsOut === 0) entry.stationsOut = f.stations.length;
      if (entry.phasesIn === 0) entry.phasesIn = f.phases.length;
      if (entry.phasesOut === 0) entry.phasesOut = f.phases.length;
      entry.verticesAdded += body.mesh.positions.length / 3 - verticesBefore;
      entry.trianglesEmitted += body.mesh.indices.length / 3 - trianglesBefore;
    }
    open.push(result.value ?? []);
    if (!result.success)
        for (const error of result.errors)
          errors.push({
            ...error,
            face: f.surface.name,
          });
  }
  return errors.length === 0
    ? { success: true, value: open }
    : { success: false, value: open, errors };
}
