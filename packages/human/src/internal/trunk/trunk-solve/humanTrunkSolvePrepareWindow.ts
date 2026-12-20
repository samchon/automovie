import { AutoMovieGeometryMotionSampling } from "@automovie/geometry";
/**
 * Smootherstep window: 1 up to `from`, falling to 0 at `to`, flat to the
 * second derivative at both ends, so a displacement cut by it leaves no
 * line where it ends.
 *
 * @param from Where the window starts to fall.
 * @param to Where it has ended.
 * @returns The window's weight at a position in millimetres.
 */
export function humanTrunkSolvePrepareWindow(
  from: number,
  to: number,
): (
  z: number,
) => number {
  const span: number = to - from;
  const smoother: (ratio: number) => number =
    AutoMovieGeometryMotionSampling.prepareMinimumJerk().share;
  return (z: number): number => 1 - smoother((z - from) / span);
}
