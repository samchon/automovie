import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IQuadrupedBarrelBar } from "./IQuadrupedBarrelBar";

/**
 * The barrel's unit lateral direction in model space.
 *
 * @param bar The posed barrel.
 * @returns The part's own X.
 */
export function lateralQuadrupedBarrel(
  bar: Pick<IQuadrupedBarrelBar, "frame">,
): IAutoMovieVector3 {
  return AutoMovieCoreQuaternion.rotateVector(bar.frame.rotation, {
    x: 1,
    y: 0,
    z: 0,
  });
}
