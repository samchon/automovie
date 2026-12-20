import { AutoMovieGeometryMeshCrossingQuery } from "../../geometry/intersection/AutoMovieGeometryMeshCrossingQuery";
import { AutoMovieGeometryPrimitiveMeshingOperations } from "../../operations/AutoMovieGeometryPrimitiveMeshingOperations";
import type {
  IAutoMovieMeasureModelCrossings,
  IAutoMovieMesh,
  IAutoMovieMeshCrossing,
  IAutoMovieModel,
  IAutoMovieModelCrossing,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { modelPartMatrices } from "../model-parts/modelPartMatrices";
import { placeModelPartMesh } from "../model-rest-geometry/placeModelPartMesh";

import type { IPlacedPart } from "./IPlacedPart";
import { bounds } from "./bounds";

const realizeGeometry = AutoMovieGeometryPrimitiveMeshingOperations.realizeGeometry;

export function measureModelCrossings(
  model: IAutoMovieModel,
  options: IAutoMovieMeasureModelCrossings.IOptions = {},
): IAutoMovieModelCrossing[] {
  const matrices: Map<IAutoMovieModelPart, number[] | null> =
    modelPartMatrices(model);
  const parts: IPlacedPart[] = [];
  for (const part of model.parts) {
    if (part.geometry.type !== "mesh" && part.geometry.type !== "bicubic-atlas")
      continue;
    const mesh: IAutoMovieMesh = placeModelPartMesh(
      realizeGeometry(part.geometry).mesh,
      matrices.get(part) ?? null,
      `model crossing part "${part.id}"`,
    );
    parts.push({ id: part.id, mesh, ...bounds(mesh) });
  }
  const contacts: IAutoMovieModelCrossing[] = [];
  for (let first: number = 0; first < parts.length; first++) {
    const here: IPlacedPart = parts[first]!;
    if (options.withinParts === true) {
      const own: IAutoMovieMeshCrossing[] =
        AutoMovieGeometryMeshCrossingQuery.measure(here.mesh, here.mesh);
      if (own.length > 0)
        contacts.push({
          part: here.id,
          other: here.id,
          triangles: own.length,
          otherTriangles: own.length,
          coplanar: own.filter(
            (entry: IAutoMovieMeshCrossing): boolean => entry.coplanar,
          ).length,
        });
    }
    for (let second: number = first + 1; second < parts.length; second++) {
      const there: IPlacedPart = parts[second]!;
      if (
        [0, 1, 2].some(
          (axis: number): boolean =>
            here.high[axis]! < there.low[axis]! ||
            here.low[axis]! > there.high[axis]!,
        )
      )
        continue;
      const ours: IAutoMovieMeshCrossing[] =
        AutoMovieGeometryMeshCrossingQuery.measure(here.mesh, there.mesh);
      const theirs: IAutoMovieMeshCrossing[] =
        AutoMovieGeometryMeshCrossingQuery.measure(there.mesh, here.mesh);
      if (ours.length === 0 && theirs.length === 0) continue;
      contacts.push({
        part: here.id,
        other: there.id,
        triangles: ours.length,
        otherTriangles: theirs.length,
        coplanar:
          ours.filter(
            (entry: IAutoMovieMeshCrossing): boolean => entry.coplanar,
          ).length +
          theirs.filter(
            (entry: IAutoMovieMeshCrossing): boolean => entry.coplanar,
          ).length,
      });
    }
  }
  return contacts;
}
