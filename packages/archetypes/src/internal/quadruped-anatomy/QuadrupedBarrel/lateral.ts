import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBar } from "./IBar";

/**
 * The barrel's unit lateral direction in model space.
 *
 * @param bar The posed barrel.
 * @returns The part's own X.
 */
export function lateral(bar: Pick<IBar, "frame">): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(bar.frame.rotation, {
    x: 1,
    y: 0,
    z: 0,
  });
}
