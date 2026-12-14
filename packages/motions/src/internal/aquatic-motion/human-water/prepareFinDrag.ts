import {
  AutoMovieCoreMotionHydrodynamics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanWater,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ZERO } from "../../reference-frames/ZERO";
import { FEET } from "./FEET";
import { SOLE_NORMAL } from "./SOLE_NORMAL";

/** Bind the force coefficient of a plate along the sole. */
export function prepareFinDrag(
  water: IAutoMovieMotionHumanWater,
): (
  bones: IAutoMovieResolvedBones,
  velocity: IAutoMovieVector3,
) => IAutoMovieVector3 {
  const {
    surface,
    density = AutoMovieCoreMotionHydrodynamics.WATER,
    fins = 0,
  } = water;
  if (fins <= 0) return (): IAutoMovieVector3 => ({ ...ZERO });
  // Hoerner, Fluid-Dynamic Drag (1965), a flat plate normal to the flow.
  const resistance: number = -0.5 * density * 1.17 * fins;
  return (
    bones: IAutoMovieResolvedBones,
    velocity: IAutoMovieVector3,
  ): IAutoMovieVector3 => {
    let drag: IAutoMovieVector3 = { ...ZERO };
    for (const slot of FEET) {
      const foot: IAutoMovieResolvedBone | undefined = bones[slot];
      if (foot === undefined || foot.worldPosition.y > surface) continue;
      const normal: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
        foot.worldRotation,
        SOLE_NORMAL,
      );
      const across: number = AutoMovieCoreVector3.dot(velocity, normal);
      drag = AutoMovieCoreVector3.add(
        drag,
        AutoMovieCoreVector3.scale(
          normal,
          resistance * Math.abs(across) * across,
        ),
      );
    }
    return drag;
  };
}
