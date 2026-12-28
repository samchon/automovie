import type { IAutoMovieResolvedFrame } from "@automovie/interface";

/**
 * The bodies with which a frame moves, each once and rising.
 *
 * It is empty for a frame that stays in the world, and for one with a delay, which no body
 * moves at that second. That of a line which meets a
 * surface is the body from which the line starts.
 */
export function frameBodies(frame: IAutoMovieResolvedFrame): readonly number[] {
  if (frame.type !== "derived") return frame.body < 0 ? [] : [frame.body];
  const found: Set<number> = new Set();
  const stack: IAutoMovieResolvedFrame[] = [frame];
  while (stack.length > 0) {
    const current: IAutoMovieResolvedFrame = stack.pop()!;
    if (current.type !== "derived") {
      if (current.body >= 0) found.add(current.body);
      continue;
    }
    switch (current.rule.type) {
      case "mass":
        for (const body of current.bodies) found.add(body);
        break;
      case "carried":
      case "aligned":
      case "between":
        for (let i = current.of.length - 1; i >= 0; --i)
          stack.push(current.of[i]!);
        break;
      case "held":
      case "delayed":
      case "base":
        break;
      case "aimed":
      case "offset":
      case "projected":
        stack.push(current.of[0]!);
        break;
    }
  }
  return Array.from(found).sort((a: number, b: number): number => a - b);
}
