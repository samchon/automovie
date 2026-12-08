import type {
  IAutoMovieSolidBody,
  IAutoMovieSolidCycle,
  IAutoMovieSolidMesh,
} from "@automovie/interface";

import { solidMeshFace } from "../solid-mesh/solidMeshFace";

export function solidBodyDraw(
  body: IAutoMovieSolidBody.IBody,
  onFailure?: (face: string, detail: string) => void,
): IAutoMovieSolidMesh.IOpen[][] {
  return body.faces.map(
    (f: IAutoMovieSolidBody.IFace): IAutoMovieSolidMesh.IOpen[] =>
      solidMeshFace(body.mesh, {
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
        onFailure:
          onFailure === undefined
            ? undefined
            : (detail: string): void => onFailure(f.surface.name, detail),
      }),
  );
}
