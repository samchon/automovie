import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISurface as IHumanSupportStepPlantsSurface } from "./ISurface";
import type { IBounds } from "./IBounds";
import { bounds } from "./bounds";
import { correction } from "./correction";

/**
 * The smallest horizontal translation to contain the whole sole on a face.
 */
export function fit(
  surface: IHumanSupportStepPlantsSurface,
  footprint: readonly IAutoMovieVector3[],
): IAutoMovieVector3 | null {
  const projected: IBounds = bounds(surface, footprint);
  const x: number | null = correction(
    projected.left,
    projected.right,
    surface.width,
  );
  const z: number | null = correction(
    projected.back,
    projected.front,
    surface.depth,
  );
  return x === null || z === null
    ? null
    : AutoMovieEngineQuaternion.rotateVector(surface.rotation, {
        x,
        y: 0,
        z,
      });
}
