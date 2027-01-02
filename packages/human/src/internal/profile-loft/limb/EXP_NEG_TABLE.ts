import { AutoMovieGeometryMath } from "@automovie/geometry";

import { EXP_MAX } from "./EXP_MAX";
import { EXP_SCALE } from "./EXP_SCALE";

/** Deterministic exp(-x) table on [0, 16] at 1/64 spacing (< 2e-9 relative error). */
export const EXP_NEG_TABLE: Float64Array = (() => {
  const n: number = EXP_MAX * EXP_SCALE + 1;
  const t: Float64Array = new Float64Array(n);
  const step: number = AutoMovieGeometryMath.exp(-1 / EXP_SCALE);
  t[0] = 1;
  for (let i: number = 1; i < n; ++i) t[i] = t[i - 1]! * step;
  return t;
})();
