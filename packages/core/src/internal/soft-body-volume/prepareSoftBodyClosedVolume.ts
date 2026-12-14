import type { IAutoMovieSoftPressure } from "@automovie/interface";

import type { ISoftBodyClosedSurface } from "./ISoftBodyClosedSurface";
import { prepareSoftBodyClosedSurface } from "./prepareSoftBodyClosedSurface";
import { softBodyClosedVolumeTimesSix } from "./softBodyClosedVolumeTimesSix";

/** Prepare the signed volume reader for the same closed surface as pressure. */
export function prepareSoftBodyClosedVolume(
  columns: number,
  rows: number,
  closure: IAutoMovieSoftPressure["closure"],
): (position: ArrayLike<number>) => number {
  const surface: ISoftBodyClosedSurface = prepareSoftBodyClosedSurface(
    columns,
    rows,
    closure,
  );
  return (position: ArrayLike<number>): number =>
    softBodyClosedVolumeTimesSix(
      surface,
      position,
      new Float64Array(3 * (surface.particles + 2)),
    ) / 6;
}
