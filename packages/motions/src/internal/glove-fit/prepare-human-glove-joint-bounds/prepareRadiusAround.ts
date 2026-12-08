import {
  AutoMovieEngineMath,
  AutoMovieEngineSwingTwistRange,
} from "@automovie/engine";
import type { IAutoMoviePreparedJointRotationFrame } from "@automovie/interface";

/** The least radius on an azimuth arc of the engine's piecewise-linear table. */
export function prepareRadiusAround(
  frame: IAutoMoviePreparedJointRotationFrame,
): (azimuth: number, extent: number) => number {
  const table: Float64Array = frame.region.table;
  const least: number = Math.min(...table);
  const radius = AutoMovieEngineSwingTwistRange.prepareRadius(frame);
  const step: number = 360 / table.length;
  return (azimuth, extent): number => {
    if (extent >= 180) return least;
    const start: number = azimuth - extent;
    const end: number = azimuth + extent;
    let kept: number = Math.min(radius(start), radius(end));
    for (let i: number = Math.ceil(start / step); i * step <= end; ++i)
      kept = Math.min(kept, table[AutoMovieEngineMath.positiveModulo(i, table.length)]!);
    return kept;
  };
}
