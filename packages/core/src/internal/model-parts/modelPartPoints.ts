import {
  AutoMovieGeometryMatrix4,
  AutoMovieGeometryPrimitiveMeshingOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieModelPartPoints,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryProductionModelOperations as SharedProductionModel } from "@automovie/geometry";
const modelPartMatrices = SharedProductionModel.modelPartMatrices;

const identityMatrix4 = AutoMovieGeometryMatrix4.identity;
const transformPoint = AutoMovieGeometryMatrix4.transformPoint;
const realizeGeometry = AutoMovieGeometryPrimitiveMeshingOperations.realizeGeometry;

export function modelPartPoints(
  model: IAutoMovieModel,
): IAutoMovieModelPartPoints.IResult {
  const matrices: Map<IAutoMovieModelPart, number[] | null> =
    modelPartMatrices(model);
  const parts: Map<IAutoMovieModelPart, IAutoMovieVector3[]> = new Map();
  const all: IAutoMovieVector3[] = [];
  const identity: number[] = identityMatrix4();
  for (const part of model.parts) {
    const positions: readonly number[] = realizeGeometry(part.geometry)
      .mesh.positions;
    const matrix: number[] = matrices.get(part) ?? identity;
    const points: IAutoMovieVector3[] = [];
    for (let index: number = 0; index + 2 < positions.length; index += 3) {
      const point: IAutoMovieVector3 = transformPoint(matrix, {
        x: positions[index]!,
        y: positions[index + 1]!,
        z: positions[index + 2]!,
      });
      points.push(point);
      all.push(point);
    }
    parts.set(part, points);
  }
  return { parts, all };
}
