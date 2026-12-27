import type { ISampled } from "./ISampled";
import type { ISampledRow } from "./ISampledRow";
import { weighRows } from "./weighRows";

/**
 * Find the diameter of the sampled positions of a fixed contact, in tolerance units.
 * The point farthest from the target need not be one of the two farthest apart.
 * No further pose is read. A half-radius ball or a short box diagonal rules out slip.
 */
export function heldSlip(samples: readonly ISampled[]): ISampled | null {
  if (samples.every(({ weight }) => weight <= 0.5)) return null;
  const fixed = (row: ISampledRow): boolean =>
    row.unit === "m" && (row.part === "x" ||
      row.part === "y" ||
      row.part === "z") &&
    row.least === row.most && row.leastRate === 0 && row.mostRate === 0;
  const same = (a: ISampledRow, b: ISampledRow): boolean =>
    a.part === b.part && a.pair === b.pair && a.least === b.least &&
    a.tolerance === b.tolerance && fixed(a) && fixed(b);
  const low: number[] = [];
  const high: number[] = [];
  const radii: Float64Array = new Float64Array(samples.length);
  for (let i: number = 0; i < samples.length; ++i) {
    const { rows } = samples[i]!;
    let squared: number = 0;
    for (let k: number = 0; k < rows.length; ++k) {
      const row: ISampledRow = rows[k]!;
      if (!fixed(row)) continue;
      const x: number = (row.value - row.least) / row.tolerance;
      low[k] = Math.min(low[k] ?? x, x);
      high[k] = Math.max(high[k] ?? x, x);
      squared += x * x;
    }
    radii[i] = Math.sqrt(squared);
  }
  let diagonal: number = 0;
  for (let k: number = 0; k < low.length; ++k) {
    if (low[k] === undefined) continue;
    const width: number = high[k]! - low[k]!;
    diagonal += width * width;
  }
  if (diagonal <= 1) return null;

  // Repeated positions have the same distance to every other sample.
  // Keep the first occurrence so a tied diameter still names the same second.
  const seen = new Set<string>();
  const distinct: number[] = [];
  for (const [i, { rows }] of samples.entries()) {
    let key: string = "";
    for (const [k, row] of rows.entries())
      if (fixed(row))
        key +=
          `/${k}:${row.part}:${row.pair}:${row.least}:${row.tolerance}:${row.value}`;
    if (key === "" || seen.has(key)) continue;
    seen.add(key);
    distinct.push(i);
  }

  // A point cannot reach farther than the opposite corner of the enclosing box.
  // Compare only the remaining pairs whose radii can beat the best displacement.
  let best: number = 1;
  let far: number = -1;
  let other: number = -1;
  for (let left: number = 0; left + 1 < distinct.length; ++left) {
    const i: number = distinct[left]!;
    const a = samples[i]!.rows;
    let limit: number = 0;
    for (let k: number = 0; k < a.length; ++k) {
      const row: ISampledRow = a[k]!;
      if (!fixed(row)) continue;
      const x: number = (row.value - row.least) / row.tolerance;
      const span: number = Math.max(high[k]! - x, x - low[k]!);
      limit += span * span;
    }
    if (limit <= best) continue;
    for (let right: number = left + 1; right < distinct.length; ++right) {
      const j: number = distinct[right]!;
      const reach: number = radii[i]! + radii[j]!;
      if (reach * reach <= best) continue;
      const b = samples[j]!.rows;
      let squared: number = 0;
      for (let k: number = 0; k < a.length && k < b.length; ++k) {
        if (!same(a[k]!, b[k]!)) continue;
        const d: number = (a[k]!.value - b[k]!.value) / a[k]!.tolerance;
        squared += d * d;
      }
      if (squared <= best) continue;
      best = squared;
      far = radii[i]! >= radii[j]! ? i : j;
      other = far === i ? j : i;
      if (best >= limit) break;
    }
  }
  if (far < 0) return null;
  const delta: ISampledRow[] = [];
  for (const [index, a] of samples[far]!.rows.entries()) {
    const b: ISampledRow | undefined = samples[other]!.rows[index];
    if (b !== undefined && same(a, b))
      delta.push({ ...a, least: b.value, most: b.value });
  }
  return weighRows(samples[far]!.second, delta);
}
