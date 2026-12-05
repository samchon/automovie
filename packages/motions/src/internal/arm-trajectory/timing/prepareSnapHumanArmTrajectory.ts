import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";

/**
 * Prepare the frame grid's instants nearest given seconds, as knots.
 *
 * The first and last instants are always knots, and no instant repeats.
 *
 * @param grid The frame grid's seconds.
 * @returns The reader of the knots' grid indices, ascending, at seconds,
 *   ascending.
 */
export function prepareSnapHumanArmTrajectory(
  grid: readonly number[],
): (times: readonly number[]) => number[] {
  const segment: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareSegment(
      grid.length,
      (index: number): number => grid[index]!,
      "next",
    );
  return (times: readonly number[]): number[] => {
    const out: number[] = [0];
    for (const t of times) {
      const k: number = segment(t);
      const near: number =
        Math.abs(grid[k + 1]! - t) <= Math.abs(grid[k]! - t) ? k + 1 : k;
      if (near > out[out.length - 1]!) out.push(near);
    }
    if (out[out.length - 1] !== grid.length - 1) out.push(grid.length - 1);
    return out;
  };
}
