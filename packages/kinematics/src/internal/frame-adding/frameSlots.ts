import type { IAutoMovieStagingAdditionTarget } from "@automovie/interface";

/**
 * Locate the frame and axes of each addition target. Coordinate targets have no
 * frames. Count each preceding target at most once, even for out-of-order requests.
 */
export function frameSlots(
  on: readonly IAutoMovieStagingAdditionTarget[],
): (
  target: number,
) => number {
  const offsets: number[] = [0];
  return (target) => {
    const end = Math.min(target, on.length);
    while (offsets.length <= end) {
      const index = offsets.length - 1;
      offsets.push(offsets[index]! + (on[index]!.type === "frame" ? 2 : 0));
    }
    return offsets[end]!;
  };
}
