import type { ICubicKnotWeights } from "./ICubicKnotWeights";

// C2 cubic through values at increasing knots, natural at open ends. A period
// closes the curve from the last knot to the first.
export function weighCubicKnots(
  knots: readonly number[],
  targets: readonly number[],
  period?: number,
): ICubicKnotWeights {
  const n: number = knots.length;
  const at = (i: number): number =>
    period === undefined ? knots[i]! : knots[((i % n) + n) % n]! + period * Math.floor(i / n);
  const wrap = (i: number): number => ((i % n) + n) % n;
  // Second derivatives at the knots as linear functions of the values.
  const system: Float64Array[] = Array.from({ length: n }, () => new Float64Array(2 * n));
  for (let i = 0; i < n; ++i) {
    const row: Float64Array = system[i]!;
    if (period === undefined && (i === 0 || i === n - 1)) {
      row[i] = 1;
      continue;
    }
    const before: number = at(i) - at(i - 1);
    const after: number = at(i + 1) - at(i);
    row[wrap(i - 1)]! += before;
    row[i]! += 2 * (before + after);
    row[wrap(i + 1)]! += after;
    row[n + wrap(i - 1)]! += 6 / before;
    row[n + i]! -= 6 / before + 6 / after;
    row[n + wrap(i + 1)]! += 6 / after;
  }
  for (let k = 0; k < n; ++k) {
    const pivot: number = system[k]![k]!;
    for (let c = 0; c < 2 * n; ++c) system[k]![c]! /= pivot;
    for (let r = 0; r < n; ++r) {
      const factor: number = system[r]![k]!;
      if (r === k || factor === 0) continue;
      for (let c = k; c < 2 * n; ++c) system[r]![c]! -= factor * system[k]![c]!;
    }
  }
  const value: Float64Array[] = [];
  const slope: Float64Array[] = [];
  for (const target of targets) {
    let i: number = 0;
    while (i < (period === undefined ? n - 2 : n - 1) && target >= at(i + 1)) ++i;
    const h: number = at(i + 1) - at(i);
    const b: number = (target - at(i)) / h;
    const a: number = 1 - b;
    const j: number = wrap(i + 1);
    const v: Float64Array = new Float64Array(n);
    const d: Float64Array = new Float64Array(n);
    v[i]! += a;
    v[j]! += b;
    d[i]! -= 1 / h;
    d[j]! += 1 / h;
    for (let c = 0; c < n; ++c) {
      const left: number = system[i]![n + c]!;
      const right: number = system[j]![n + c]!;
      v[c]! += ((a ** 3 - a) * left + (b ** 3 - b) * right) * h * h / 6;
      d[c]! += ((3 * b * b - 1) * right - (3 * a * a - 1) * left) * h / 6;
    }
    value.push(v);
    slope.push(d);
  }
  return { value, slope };
}
