import type { IAutoMovieFilmOptics } from "@automovie/interface";

/**
 * The pyramid level each glare kernel is blurred at on a frame `height` pixels
 * tall, in kernel order: `max(0, floor(log2(deviation * height / 2)))`, the
 * deepest level that still leaves the kernel two level pixels of deviation, in
 * its narrower direction if it is a streak.
 */
export function filmGlareLevels(
  height: number,
  kernels: readonly IAutoMovieFilmOptics.IGlareKernel[],
): number[] {
  return kernels.map(
    ({ deviation, streak }: IAutoMovieFilmOptics.IGlareKernel): number =>
      Math.max(
        0,
        Math.floor(
          Math.log2(
            (Math.min(deviation, streak?.deviation ?? deviation) * height) / 2,
          ),
        ),
      ),
  );
}
