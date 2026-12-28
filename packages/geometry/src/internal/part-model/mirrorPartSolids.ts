import type { IAutoMovieCompiledModel, IAutoMoviePhysicalShape } from "@automovie/interface";

import { mirrorFrame } from "../model-runtime/mirrorFrame";
import { mirrorPartHull } from "./mirrorPartHull";

/** Reflect a carrier's colliders independently of whether they have a drawing. */
export function mirrorPartSolids(
  solids: readonly IAutoMoviePhysicalShape[],
  across: "x" | "y" | "z",
  cell?: IAutoMovieCompiledModel.ICell | null,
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
}
