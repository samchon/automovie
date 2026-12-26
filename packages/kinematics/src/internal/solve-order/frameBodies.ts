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
  switch (frame.rule.type) {
    case "mass":
      return Array.from(new Set(frame.bodies)).sort(
        (a: number, b: number): number => a - b,
      );
    case "carried":
    case "aligned":
    case "between":
      return Array.from(new Set(frame.of.flatMap(frameBodies))).sort(
        (a: number, b: number): number => a - b,
      );
    case "held":
    case "delayed":
    case "base":
      return [];
    case "aimed":
    case "offset":
    case "projected":
      return frameBodies(frame.of[0]!);
  }
}
