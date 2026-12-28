import type { IAutoMovieResolvedFrame } from "@automovie/interface";

/** List the frames inside a frame that stay where they were at one moment. */
export function heldFrames(
  frame: IAutoMovieResolvedFrame,
  moment: number,
): readonly IAutoMovieResolvedFrame[] {
  if (frame.type !== "derived") return [];
  const result: IAutoMovieResolvedFrame[] = [];
  const stack: IAutoMovieResolvedFrame[] = [frame];
  while (stack.length > 0) {
    const current: IAutoMovieResolvedFrame = stack.pop()!;
    if (current.type !== "derived") continue;
    if (current.rule.type === "held" && current.moment === moment) {
      for (const one of current.of) result.push(one);
      continue;
    }
    for (let i = current.of.length - 1; i >= 0; --i)
      stack.push(current.of[i]!);
  }
  return result;
}
