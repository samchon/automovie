import type { IAutoMovieFilmOptics } from "@automovie/interface";

/**
 * The kernels that spread light at one second, their weights divided by their
 * sum so the spread keeps the frame's energy. Empty when the optics state no
 * glare, a strength of zero or no kernel.
 */
export function filmGlareKernels(
  glare: IAutoMovieFilmOptics.IGlare | undefined,
): IAutoMovieFilmOptics.IGlareKernel[] {
  if (glare === undefined || glare.strength <= 0) return [];
  const total: number = glare.kernels.reduce(
    (sum: number, kernel: IAutoMovieFilmOptics.IGlareKernel): number =>
      sum + kernel.weight,
    0,
  );
  return glare.kernels.map(
    ({
      deviation,
      weight,
    }: IAutoMovieFilmOptics.IGlareKernel): IAutoMovieFilmOptics.IGlareKernel => ({
      deviation,
      weight: weight / total,
    }),
  );
}
