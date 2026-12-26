import type { IAutoMovieResolvedFrame } from "@automovie/interface";

/**
 * Numbers of the bodies whose pose a frame reads at `at` or later.
 *
 * A snapshot at the start is fixed over the movement that follows. When choosing that
 * very starting pose, it still reads the pose being chosen.
 *
 * @param choosingStart Whether the pose at `at` is itself still being chosen.
 */
export function liveBodiesOfFrame(
  frame: IAutoMovieResolvedFrame,
  seconds: Float64Array,
  at: number,
  choosingStart: boolean = false,
): readonly number[] {
  if (frame.type === "derived") {
    if (frame.rule.type === "held") {
      const then = seconds[frame.moment]!;
      if (then < at || (!choosingStart && then === at)) return [];
    }
    return [
      ...frame.bodies,
      ...frame.of.flatMap((inner) => liveBodiesOfFrame(inner, seconds, at, choosingStart)),
    ];
  }
  return frame.body === -1 ? [] : [frame.body];
}
