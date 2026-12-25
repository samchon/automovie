import type { IAutoMovieResolvedFrame } from "@automovie/interface";

/**
 * How many seconds before its own a frame reads something, one entry for each
 * way into it. A frame that reads nothing earlier has 0 alone.
 *
 * Delays inside of each other add up. One that stays from another moment, or
 * that a base places, is told by a movement of its own and is not looked into.
 */
export function delaysOfFrame(
  frame: IAutoMovieResolvedFrame,
): readonly number[] {
  if (frame.type !== "derived") return [0];
  const { rule, of } = frame;
  if (rule.type === "held" || rule.type === "base") return [0];
  const inner: readonly number[] = of.flatMap(delaysOfFrame);
  if (rule.type === "delayed") return inner.map((one) => one + rule.seconds);
  return inner.length === 0 ? [0] : inner;
}
