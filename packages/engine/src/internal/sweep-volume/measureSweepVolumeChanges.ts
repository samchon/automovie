import type {
  IAutoMovieSweepFrame,
  IAutoMovieSweepSurface,
  IAutoMovieVector3,
} from "@automovie/interface";

import { SWEEP_VOLUME_STEPS } from "./SWEEP_VOLUME_STEPS";
import { writeSweepVolumeChanges } from "./writeSweepVolumeChanges";

/** Read the frame changes on the standard volume integration grid. */
export function measureSweepVolumeChanges(
  surface: IAutoMovieSweepSurface,
): Float64Array {
  const frames: Float64Array = new Float64Array(
    12 * (2 * SWEEP_VOLUME_STEPS + 1),
  );
  for (let j: number = 0; j <= 2 * SWEEP_VOLUME_STEPS; ++j) {
    const f: IAutoMovieSweepFrame = surface.frame(
      j / (2 * SWEEP_VOLUME_STEPS),
    );
    frames.set(
      [f.origin, f.x, f.y, f.normal].flatMap(
        (v: IAutoMovieVector3): number[] => [v.x, v.y, v.z],
      ),
      12 * j,
    );
  }
  const changes: Float64Array = new Float64Array(3 * SWEEP_VOLUME_STEPS);
  writeSweepVolumeChanges(frames, changes);
  return changes;
}
