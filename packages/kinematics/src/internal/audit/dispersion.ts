import type { IAutoMovieCompilerMotion as Motion } from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";

// SciPy e29dcb6 scipy/stats/_stats_py.py:1189-1215 and tests/test_stats.py:3533-3547.
// Centre each coordinate independently. Scale its range before squaring, as in
// Eigen 0688b92 Eigen/src/Core/StableNorm.h:52-75 and test/stable_norm.cpp:106-116.
function spread(count: number, read: (index: number) => number): number {
  let low = Infinity, high = -Infinity;
  for (let i = 0; i < count; ++i) {
    const value = read(i);
    if (!Number.isFinite(value)) return NaN;
    low = Math.min(low, value);
    high = Math.max(high, value);
  }
  if (low === high) return 0;
  const centre = low < 0 && high > 0 ? 0 : low;
  const scale = Math.max(centre - low, high - centre);
  let sum = 0;
  for (let i = 0; i < count; ++i) sum += (read(i) - centre) / scale;
  const mean = sum / count;
  let squares = 0;
  for (let i = 0; i < count; ++i) squares += ((read(i) - centre) / scale - mean) ** 2;
  const result = scale * Math.sqrt(squares / count);
  return result === 0 ? NaN : result;
}

export const dispersion: Motion["dispersion"] = (request) => {
  const { unit, values } = request;
  const n = values.length;
  const value = n === 0 ? NaN : unit === "s" || unit === "deg" ? spread(n, (i) => values[i]!)
    : unit === "m" ? Math.hypot(...(["x", "y", "z"] as const).map((axis) =>
      spread(n, (i) => values[i]?.[axis] ?? NaN))) : NaN;
  return Number.isFinite(value) ? { success: true, value } : motionFailure("motion.dispersion", "range", n,
    "a nonempty finite series in one unit", "The observations have no representable population spread.");
};
