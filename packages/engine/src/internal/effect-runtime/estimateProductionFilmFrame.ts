import type { IAutoMovieProductionFrameRate } from "@automovie/interface";

export function estimateProductionFilmFrame(
  time: number,
  frameRate: IAutoMovieProductionFrameRate,
  round: (value: number) => number,
): number | null {
  const frame: number = Math.max(
    0,
    round((time * frameRate.numerator) / frameRate.denominator),
  );
  return frame <= Number.MAX_SAFE_INTEGER - 2 ? frame : null;
}
