import type {
  IAutoMovieCompiledModel,
  IAutoMovieModelPart,
  IAutoMoviePhysicalShape,
  IAutoMoviePrimitiveShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { transformMesh } from "../mesh-building/transformMesh";
import { scalePartHull } from "./scalePartHull";
import { scalePartSolids } from "./scalePartSolids";

/**
 * Uniformly scale a part's local geometry, convex cell, and physical colliders by a positive
 * finite `factor`.
 *
 * Preserves triangle winding and outward unit normals, scales lengths by `factor`, cell volume
 * by `factor^3`, and unit central inertia (`m^2`) by `factor^2`.
 */
export function scalePartGeometry(
  geometry: IAutoMovieModelPart["geometry"],
  cell: IAutoMovieCompiledModel.ICell | null,
  solids: readonly IAutoMoviePhysicalShape[],
  factor: number,
): {
  readonly geometry: IAutoMovieModelPart["geometry"];
  readonly cell: IAutoMovieCompiledModel.ICell | null;
  readonly solids: readonly IAutoMoviePhysicalShape[];
} {
  const scaleVec = (v: IAutoMovieVector3): IAutoMovieVector3 => ({
    x: v.x * factor,
    y: v.y * factor,
    z: v.z * factor,
  });
  const scale3: IAutoMovieVector3 = { x: factor, y: factor, z: factor };
  const s2: number = factor * factor;
  const s3: number = s2 * factor;

  let scaledGeometry: IAutoMovieModelPart["geometry"];
  switch (geometry.type) {
    case "primitive":
      scaledGeometry = {
        type: "primitive",
        shape: scalePrimitiveShape(geometry.shape, factor),
      };
      break;
    case "mesh": {
      const targets = geometry.mesh.targets?.map((target) => ({
        ...target,
        positions: Array.from(target.positions, (value: number): number => value * factor),
      }));
      scaledGeometry = {
        type: "mesh",
        mesh: {
          ...transformMesh(geometry.mesh, { scale: scale3 }),
          ...(targets !== undefined ? { targets } : {}),
        },
      };
      break;
    }
    case "bicubic-atlas":
      scaledGeometry = {
        ...geometry,
        controls: geometry.controls.map(scaleVec),
        tolerance: geometry.tolerance * factor,
        ...(geometry.sourceFit !== undefined
          ? {
              sourceFit: {
                ...geometry.sourceFit,
                maximumResidual:
                  geometry.sourceFit.maximumResidual !== null
                    ? geometry.sourceFit.maximumResidual * factor
                    : null,
              },
            }
          : {}),
      };
      break;
  }

  let scaledCell: (ReturnType<typeof scalePartHull> & IAutoMovieCompiledModel.ICell) | null = null;
  if (cell !== null) {
    const { points, hull } = scalePartHull(cell.points, cell.hull, factor);
    scaledCell = {
      ...cell,
      points,
      hull: hull!,
      volume: cell.volume * s3,
      centroid: scaleVec(cell.centroid),
      unit: {
        x: cell.unit.x * s2,
        y: cell.unit.y * s2,
        z: cell.unit.z * s2,
      },
      geometry:
        cell.geometry === geometry && scaledGeometry.type === "mesh"
          ? scaledGeometry
          : {
              type: "mesh",
              mesh: transformMesh(cell.geometry.mesh, { scale: scale3 }),
            },
    };
  }

  return {
    geometry: scaledGeometry,
    cell: scaledCell,
    solids: scalePartSolids(solids, factor, cell, scaledCell),
  };
}

function scalePrimitiveShape(
  shape: IAutoMoviePrimitiveShape,
  factor: number,
): IAutoMoviePrimitiveShape {
  switch (shape.type) {
    case "box":
      return {
        ...shape,
        width: shape.width * factor,
        height: shape.height * factor,
        depth: shape.depth * factor,
      };
    case "sphere":
      return {
        ...shape,
        radius: shape.radius * factor,
        ...(shape.deviation !== undefined
          ? { deviation: shape.deviation * factor }
          : {}),
      };
    case "capsule":
      return {
        ...shape,
        radius: shape.radius * factor,
        height: shape.height * factor,
        ...(shape.deviation !== undefined
          ? { deviation: shape.deviation * factor }
          : {}),
      };
    case "cylinder":
      return {
        ...shape,
        radius: shape.radius * factor,
        height: shape.height * factor,
        ...(shape.deviation !== undefined
          ? { deviation: shape.deviation * factor }
          : {}),
      };
    case "cone":
      return {
        ...shape,
        radius: shape.radius * factor,
        height: shape.height * factor,
        ...(shape.deviation !== undefined
          ? { deviation: shape.deviation * factor }
          : {}),
      };
    case "plane":
      return {
        ...shape,
        width: shape.width * factor,
        depth: shape.depth * factor,
      };
  }
}
