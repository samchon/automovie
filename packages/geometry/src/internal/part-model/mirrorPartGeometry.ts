import type {
  IAutoMovieCompiledModel,
  IAutoMovieModelPart,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { transformMesh } from "../mesh-building/transformMesh";
import { mirrorFrame } from "../model-runtime/mirrorFrame";
import { mirrorPartHull } from "./mirrorPartHull";

/**
 * Reflect a part's local mesh geometry, convex cell, and physical collision shapes across
 * the coordinate plane normal to `across` (`x = 0`, `y = 0`, or `z = 0`).
 *
 * Reverses triangle winding on meshes so outward normals remain outward; leaves
 * reflection-symmetric primitives unchanged while mirroring their rigid transforms.
 */
export function mirrorPartGeometry(
  geometry: IAutoMovieModelPart["geometry"],
  cell: IAutoMovieCompiledModel.ICell | null,
  solids: readonly IAutoMoviePhysicalShape[],
  across: "x" | "y" | "z",
): {
  readonly geometry: IAutoMovieModelPart["geometry"];
  readonly cell: IAutoMovieCompiledModel.ICell | null;
  readonly solids: readonly IAutoMoviePhysicalShape[];
} {
  const scale: IAutoMovieVector3 = {
    x: across === "x" ? -1 : 1,
    y: across === "y" ? -1 : 1,
    z: across === "z" ? -1 : 1,
  };
  const plane = {
    point: { x: 0, y: 0, z: 0 },
    normal: {
      x: across === "x" ? 1 : 0,
      y: across === "y" ? 1 : 0,
      z: across === "z" ? 1 : 0,
    },
  };
  const flipVec = (v: IAutoMovieVector3): IAutoMovieVector3 => ({
    x: across === "x" ? -v.x : v.x,
    y: across === "y" ? -v.y : v.y,
    z: across === "z" ? -v.z : v.z,
  });
  const flipQuat = (q: IAutoMovieQuaternion): IAutoMovieQuaternion =>
    across === "x"
      ? { x: q.x, y: -q.y, z: -q.z, w: q.w }
      : across === "y"
        ? { x: -q.x, y: q.y, z: -q.z, w: q.w }
        : { x: -q.x, y: -q.y, z: q.z, w: q.w };

  // Deltas are directions, so reflection changes one component without any translation.
  const axis = across === "x" ? 0 : across === "y" ? 1 : 2;
  const reflect = (values: ArrayLike<number>): number[] =>
    Array.from(values, (value, i) => i % 3 === axis ? -value : value);
  const targets = geometry.type === "mesh" && geometry.mesh.targets?.map((target) => ({
    ...target,
    positions: reflect(target.positions),
    normals: target.normals && reflect(target.normals),
  }));
  const reflectedGeometry: IAutoMovieModelPart["geometry"] =
    geometry.type === "mesh"
      ? { type: "mesh", mesh: { ...transformMesh(geometry.mesh, { scale }), ...(targets && { targets }) } }
      : geometry;

  let reflectedCell: IAutoMovieCompiledModel.ICell | null = null;
  if (cell !== null) {
    const { points, hull } = mirrorPartHull(cell.points, cell.hull, across);
    reflectedCell = {
      ...cell,
      points,
      hull: hull!,
      centroid: flipVec(cell.centroid),
      inertiaRotation: flipQuat(cell.inertiaRotation),
      geometry:
        cell.geometry === geometry && reflectedGeometry.type === "mesh"
          ? reflectedGeometry
          : {
              type: "mesh",
              mesh: transformMesh(cell.geometry.mesh, { scale }),
            },
    };
  }

  const reflectedSolids: readonly IAutoMoviePhysicalShape[] = solids.map(
    (solid: IAutoMoviePhysicalShape): IAutoMoviePhysicalShape => {
      const mirroredFrame = mirrorFrame(
        {
          translation: solid.transform.position,
          rotation: solid.transform.rotation,
          scale: { x: 1, y: 1, z: 1 },
        },
        plane,
        across,
      );
      const transform = {
        position: mirroredFrame.translation,
        rotation: mirroredFrame.rotation,
      };
      if (solid.kind !== "hull") {
        return { ...solid, transform };
      }
      const { points, hull } = mirrorPartHull(
        solid.points,
        solid.hull ?? cell?.hull,
        across,
      );
      return {
        ...solid,
        transform,
        points,
        ...(hull !== undefined ? { hull } : {}),
      };
    },
  );

  return {
    geometry: reflectedGeometry,
    cell: reflectedCell,
    solids: reflectedSolids,
  };
}
