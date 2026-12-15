import type {
  IAutoMovieResult,
  IAutoMovieSolidBody,
  IAutoMovieSolidCycle,
  IAutoMovieSolidMesh,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import type { ISolidGridReadings } from "../solid-chart-mesh/ISolidGridReadings";
import type { IRealizationFamilyProfile } from "../solid-construction/IRealizationFamilyProfile";
import type { IRealizationProfiler } from "../solid-construction/IRealizationProfiler";
import { solidMeshFace } from "../solid-mesh/solidMeshFace";

export function solidBodyDraw(
  body: IAutoMovieSolidBody.IBody,
  profiler?: IRealizationProfiler,
  readings?: WeakMap<IAutoMovieSolidSurface, ISolidGridReadings>,
): IAutoMovieResult<IAutoMovieSolidMesh.IOpen[][], IAutoMovieSolidMesh.IDrawError> {
  const open: IAutoMovieSolidMesh.IOpen[][] = [];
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
        ? solidMeshFace(body.mesh, faceInput, undefined, sampled)
        : profiler.measure(
            "mesh.draw",
            f.surface.name,
            "face",
            (): ReturnType<typeof solidMeshFace> =>
              solidMeshFace(body.mesh, faceInput, profiler, sampled),
          );
    if (sampled !== undefined) readings?.delete(f.surface);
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
