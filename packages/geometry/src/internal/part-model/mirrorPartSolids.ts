import type { IAutoMovieCompiledModel, IAutoMoviePhysicalShape } from "@automovie/interface";

import { mirrorFrame } from "../model-runtime/mirrorFrame";
import { mirrorPartHull } from "./mirrorPartHull";

/** Reflect a carrier's colliders independently of whether they have a drawing. */
export function mirrorPartSolids(
  solids: readonly IAutoMoviePhysicalShape[],
  across: "x" | "y" | "z",
  cell?: IAutoMovieCompiledModel.ICell | null,
  mirroredCell?: ReturnType<typeof mirrorPartHull> | null,
): readonly IAutoMoviePhysicalShape[] {
  const plane = {
    point: { x: 0, y: 0, z: 0 },
    normal: {
      x: across === "x" ? 1 : 0,
      y: across === "y" ? 1 : 0,
      z: across === "z" ? 1 : 0,
    },
  };
  return solids.map(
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
      const capsule = solid.affineCapsule;
      const affineCapsule = capsule && {
        ...capsule,
        a: { ...capsule.a, [across]: -capsule.a[across] },
        b: { ...capsule.b, [across]: -capsule.b[across] },
      };
      if (
        cell !== null &&
        cell !== undefined &&
        mirroredCell !== null &&
        mirroredCell !== undefined &&
        solid.points === cell.points &&
        (solid.hull === undefined || solid.hull === cell.hull)
      ) {
        return {
          ...solid,
          transform,
          ...(affineCapsule && { affineCapsule }),
          points: mirroredCell.points,
          ...(mirroredCell.hull !== undefined ? { hull: mirroredCell.hull } : {}),
        };
      }
      const { points, hull } = mirrorPartHull(
        solid.points,
        // The hull of the cell describes the points of the cell alone.
        solid.hull ?? (solid.points === cell?.points ? cell.hull : undefined),
        across,
      );
      return {
        ...solid,
        transform,
        ...(affineCapsule && { affineCapsule }),
        points,
        ...(hull !== undefined ? { hull } : {}),
      };
    },
  );
}
