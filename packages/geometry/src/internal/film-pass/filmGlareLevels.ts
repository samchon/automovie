import { AutoMovieGeometryFilmGlareKernels } from "../../render/AutoMovieGeometryFilmGlareKernels";

/**
 * The pyramid level each glare kernel is blurred at on a frame `height` pixels
 * tall, in kernel order: `max(0, floor(log2(sigma * height / 2)))`, the deepest
 * level that still leaves the kernel two level pixels of deviation.
 */
export function filmGlareLevels(height: number): number[] {
  return AutoMovieGeometryFilmGlareKernels.map(
    ({ sigma }: AutoMovieGeometryFilmGlareKernels.IKernel): number =>
      Math.max(0, Math.floor(Math.log2((sigma * height) / 2))),
  );
}
