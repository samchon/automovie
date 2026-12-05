import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3, IAutoMovieQuaternion } from "@automovie/interface";

import type { ISurface as IHumanSupportStepPlantsSurface } from "./ISurface";
import type { IBounds } from "./IBounds";

/**
 * Project all sole points onto one material plane.
 */
export function bounds(
  surface: IHumanSupportStepPlantsSurface,
  sole: readonly IAutoMovieVector3[],
): IBounds {
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    surface.rotation,
  );
  let left: number = Infinity;
  let right: number = -Infinity;
  let back: number = Infinity;
  let front: number = -Infinity;
  for (const point of sole) {
    const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(point, surface.origin),
    );
    left = Math.min(left, local.x);
    right = Math.max(right, local.x);
    back = Math.min(back, local.z);
    front = Math.max(front, local.z);
  }
  return { left, right, back, front };
}
