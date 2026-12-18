import type { IAutoMovieConstructionSplit } from "@automovie/interface";

import { positiveModulo } from "../scalar-arithmetic/scalarArithmetic/positiveModulo";
import { smootherstep } from "../unit-step/smootherstep";

export function weightConstructionSplitBand(
  c: number,
  crease: IAutoMovieConstructionSplit.ICrease | undefined,
): number {
  if (crease === undefined) return 0;
  const turn: number = 2 * Math.PI;
  const x: number = positiveModulo(c - crease.start, turn);
  const span: number = crease.end - crease.start;
  if (x <= span) return 1;
  const d: number = Math.min(x - span, turn - x);
  if (d >= crease.transition) return 0;
  return 1 - smootherstep(d / crease.transition);
}
