import type {
  IAutoMovieMeasureModelCrossings,
  IAutoMovieMesh,
  IAutoMovieMeshCrossing,
  IAutoMovieModel,
  IAutoMovieModelCrossing,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { AutoMovieGeometryMeshCrossingQuery } from "../../geometry/intersection/AutoMovieGeometryMeshCrossingQuery";
import * as AutoMovieGeometryPrimitiveMeshingOperations from "../../operations/AutoMovieGeometryPrimitiveMeshingOperations";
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
      realizeGeometry(part.geometry, "complete").mesh,
      matrices.get(part) ?? null,
      `model crossing part "${part.id}"`,
    );
    parts.push({ id: part.id, mesh, ...bounds(mesh) });
  }
  const queries: (AutoMovieGeometryMeshCrossingQuery | undefined)[] = new Array(
    parts.length,
  );
  const queryOf = (index: number): AutoMovieGeometryMeshCrossingQuery =>
    (queries[index] ??= AutoMovieGeometryMeshCrossingQuery.prepare(
      parts[index]!.mesh,
    ));
  const contacts: IAutoMovieModelCrossing[] = [];
  for (let first: number = 0; first < parts.length; first++) {
    const here: IPlacedPart = parts[first]!;
    if (options.withinParts === true) {
      // Whether each crossed triangle is only overlapped in its plane. Every
      // triangle lies on itself, which is no crossing.
      const own: Map<number, boolean> = new Map();
      for (const { triangle, other, coplanar } of queryOf(first).measure(
        here.mesh, { allPairs: true },
      ))
        if (triangle !== other)
          own.set(triangle, coplanar && own.get(triangle) !== false);
      if (own.size > 0)
        contacts.push({
          part: here.id,
          other: here.id,
          triangles: own.size,
          otherTriangles: own.size,
          coplanar: [...own.values()].filter(Boolean).length,
        });
    }
    for (let second: number = first + 1; second < parts.length; second++) {
      const there: IPlacedPart = parts[second]!;
      if (
        here.high[0]! < there.low[0]! ||
        here.low[0]! > there.high[0]! ||
        here.high[1]! < there.low[1]! ||
        here.low[1]! > there.high[1]! ||
        here.high[2]! < there.low[2]! ||
        here.low[2]! > there.high[2]!
      )
        continue;
      const thereQuery: AutoMovieGeometryMeshCrossingQuery = queryOf(second);
      const hereQuery: AutoMovieGeometryMeshCrossingQuery = queryOf(first);
      if (!thereQuery.crosses(hereQuery)) continue;
      const ours: IAutoMovieMeshCrossing[] = thereQuery.measure(here.mesh);
      const theirs: IAutoMovieMeshCrossing[] = hereQuery.measure(there.mesh);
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
