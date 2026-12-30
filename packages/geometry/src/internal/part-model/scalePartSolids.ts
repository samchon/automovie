import type {
  IAutoMovieCompiledModel,
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { scalePartHull } from "./scalePartHull";

/** Uniformly scale a carrier's physical colliders and their link-local translations by `factor`. */
export function scalePartSolids(
  solids: readonly IAutoMoviePhysicalShape[],
  factor: number,
  cell?: IAutoMovieCompiledModel.ICell | null,
  scaledCell?: ReturnType<typeof scalePartHull> | null,
): readonly IAutoMoviePhysicalShape[] {
  const scaleVec = (v: IAutoMovieVector3): IAutoMovieVector3 => ({
    x: v.x * factor,
    y: v.y * factor,
    z: v.z * factor,
  });
  return solids.map(
    (solid: IAutoMoviePhysicalShape): IAutoMoviePhysicalShape => {
      const transform = {
        position: scaleVec(solid.transform.position),
        rotation: solid.transform.rotation,
      };
      switch (solid.kind) {
        case "sphere":
          return {
            ...solid,
            transform,
            radius: solid.radius * factor,
          };
        case "capsule":
          return {
            ...solid,
            transform,
            radius: solid.radius * factor,
            halfLength: solid.halfLength * factor,
          };
        case "box":
          return {
            ...solid,
            transform,
            halfExtents: scaleVec(solid.halfExtents),
          };
        case "hull": {
          if (
            cell !== null &&
            cell !== undefined &&
            scaledCell !== null &&
            scaledCell !== undefined &&
            solid.points === cell.points &&
            (solid.hull === undefined || solid.hull === cell.hull)
          ) {
            return {
              ...solid,
              transform,
              points: scaledCell.points,
              ...(scaledCell.hull !== undefined ? { hull: scaledCell.hull } : {}),
            };
          }
          const { points, hull } = scalePartHull(
            solid.points,
            solid.hull ?? cell?.hull,
            factor,
          );
          return {
            ...solid,
            transform,
            points,
            ...(hull !== undefined ? { hull } : {}),
          };
        }
      }
    },
  );
}
