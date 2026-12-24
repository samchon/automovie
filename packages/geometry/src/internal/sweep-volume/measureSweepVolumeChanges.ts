import type {
  IAutoMovieOrientedPlane,
  IAutoMovieSweepSurface,
} from "@automovie/interface";

import type { ICompiledSweepSurface } from "../mesh-sweep/ICompiledSweepSurface";
import { SWEEP_VOLUME_STEPS } from "./SWEEP_VOLUME_STEPS";
import { writeSweepVolumeChanges } from "./writeSweepVolumeChanges";

/** Read the frame changes on a volume integration grid, the standard one unless `steps` says otherwise. */
export function measureSweepVolumeChanges(
  surface: IAutoMovieSweepSurface,
  steps: number = SWEEP_VOLUME_STEPS,
): Float64Array {
  const halfSteps: number = 2 * steps;
  const frames: Float64Array = new Float64Array(12 * (halfSteps + 1));
  const compiled: IAutoMovieSweepSurface & Partial<ICompiledSweepSurface> =
    surface;
  if (compiled.writeFrame !== undefined) {
    const writeFrame: (u: number, out: Float64Array, at: number) => void =
      compiled.writeFrame;
    for (let j: number = 0; j <= halfSteps; ++j)
      writeFrame(j / halfSteps, frames, 12 * j);
  } else {
    for (let j: number = 0; j <= halfSteps; ++j) {
      const f: IAutoMovieOrientedPlane = surface.frame(j / halfSteps);
      const off: number = 12 * j;
      frames[off] = f.origin.x;
      frames[off + 1] = f.origin.y;
      frames[off + 2] = f.origin.z;
      frames[off + 3] = f.x.x;
      frames[off + 4] = f.x.y;
      frames[off + 5] = f.x.z;
      frames[off + 6] = f.y.x;
      frames[off + 7] = f.y.y;
      frames[off + 8] = f.y.z;
      frames[off + 9] = f.normal.x;
      frames[off + 10] = f.normal.y;
      frames[off + 11] = f.normal.z;
    }
  }
  const changes: Float64Array = new Float64Array(3 * steps);
  writeSweepVolumeChanges(frames, changes);
  return changes;
}
