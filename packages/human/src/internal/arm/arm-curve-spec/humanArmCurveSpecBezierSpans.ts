import type { IAutoMovieHumanArmCurveSpec } from "@automovie/interface";

/**
 * Number of cubic spans in a chain; throws on a layout that is not 3n + 1
 * (open) or 3n (closed).
 */
export function humanArmCurveSpecBezierSpans(
  chain: IAutoMovieHumanArmCurveSpec.IBezierChain,
): number {
  const n: number = chain.closed
    ? chain.points.length / 3
    : (chain.points.length - 1) / 3;
  if (!Number.isInteger(n) || n < 1)
    throw new Error(
      "A Bézier chain needs 3n + 1 points (open) or 3n (closed)",
    );
  return n;
}
