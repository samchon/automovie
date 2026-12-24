import type { IAutoMovieCompilerMotion as Motion } from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";

export const dispersion: Motion["audit"]["dispersion"] = (request) => {
  const { unit, values } = request;
  const n = values.length;
  const value = n === 0
    ? NaN
    : unit === "s" || unit === "deg"
      ? spreadNumbers(values)
      : unit === "m"
        ? Math.hypot(
            spreadAxis(values, "x"),
            spreadAxis(values, "y"),
            spreadAxis(values, "z"),
          )
        : NaN;
  return Number.isFinite(value)
    ? { success: true, value }
    : motionFailure(
        "motion.dispersion",
        "range",
        n,
        "a nonempty finite series in one unit",
        "The observations have no representable population spread.",
      );
};

// SciPy e29dcb6 scipy/stats/_stats_py.py:1189-1215 and tests/test_stats.py:3533-3547.
// Centre each coordinate independently. Scale its range before squaring, as in
// Eigen 0688b92 Eigen/src/Core/StableNorm.h:52-75 and test/stable_norm.cpp:106-116.
function spreadNumbers(values: readonly number[]): number {
  const count = values.length;
  let low = Infinity, high = -Infinity;
  for (let i = 0; i < count; ++i) {
    const value = values[i]!;
    if (!Number.isFinite(value)) return NaN;
    if (value < low) low = value;
    if (value > high) high = value;
  }
  if (low === high) return 0;
  const centre = low < 0 && high > 0 ? 0 : low;
  const scale = Math.max(centre - low, high - centre);
  let sum = 0;
  for (let i = 0; i < count; ++i) sum += (values[i]! - centre) / scale;
  const mean = sum / count;
  let squares = 0;
  for (let i = 0; i < count; ++i) {
    const delta = (values[i]! - centre) / scale - mean;
    squares += delta * delta;
  }
  const result = scale * Math.sqrt(squares / count);
  return result === 0 ? NaN : result;
}

function spreadAxis(
  values: readonly { readonly x: number; readonly y: number; readonly z: number }[],
  axis: "x" | "y" | "z",
): number {
  const count = values.length;
  let low = Infinity, high = -Infinity;
  for (let i = 0; i < count; ++i) {
    const value = values[i]?.[axis] ?? NaN;
    if (!Number.isFinite(value)) return NaN;
    if (value < low) low = value;
    if (value > high) high = value;
  }
  if (low === high) return 0;
  const centre = low < 0 && high > 0 ? 0 : low;
  const scale = Math.max(centre - low, high - centre);
  let sum = 0;
  for (let i = 0; i < count; ++i) sum += (values[i]![axis] - centre) / scale;
  const mean = sum / count;
  let squares = 0;
  for (let i = 0; i < count; ++i) {
    const delta = (values[i]![axis] - centre) / scale - mean;
    squares += delta * delta;
  }
  const result = scale * Math.sqrt(squares / count);
  return result === 0 ? NaN : result;
}
