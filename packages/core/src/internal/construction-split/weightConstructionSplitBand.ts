import type { IAutoMovieConstructionSplit } from "@automovie/interface";

export function weightConstructionSplitBand(
  c: number,
  crease: IAutoMovieConstructionSplit.ICrease | undefined,
): number {
  if (crease === undefined) return 0;
  const turn: number = 2 * Math.PI;
  const x: number = (((c - crease.start) % turn) + turn) % turn;
  const span: number = crease.end - crease.start;
  if (x <= span) return 1;
  const d: number = Math.min(x - span, turn - x);
  if (d >= crease.transition) return 0;
  const t: number = d / crease.transition;
  return 1 - t * t * t * (10 - 15 * t + 6 * t * t);
}
