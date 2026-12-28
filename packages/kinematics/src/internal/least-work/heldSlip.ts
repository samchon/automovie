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
  const sampleValues: (readonly number[] | null)[] = new Array(samples.length);
  const sampleIndices: (readonly number[] | null)[] = new Array(samples.length);
  for (let i: number = 0; i < samples.length; ++i) {
    const { rows } = samples[i]!;
    let squared: number = 0;
    let vals: number[] | null = null;
    let idxs: number[] | null = null;
    for (let k: number = 0; k < rows.length; ++k) {
      const row: ISampledRow = rows[k]!;
      if (!fixed(row)) continue;
      const v: number = row.value;
      const x: number = (v - row.least) / row.tolerance;
      low[k] = Math.min(low[k] ?? x, x);
      high[k] = Math.max(high[k] ?? x, x);
      squared += x * x;
      if (vals === null) {
        vals = [];
        idxs = [];
      }
      vals.push(v);
      idxs!.push(k);
    }
    radii[i] = Math.sqrt(squared);
    sampleValues[i] = vals;
    sampleIndices[i] = idxs;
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
  const buckets: Map<number, number[]> = new Map();
  const distinct: number[] = [];
  for (let i: number = 0; i < samples.length; ++i) {
    const vals = sampleValues[i];
    const idxs = sampleIndices[i];
    if (vals === null || idxs === null) continue;
    const rows = samples[i]!.rows;
    const key: number = vals[0]!;
    let list: number[] | undefined = buckets.get(key);
    let duplicate: boolean = false;
    if (list !== undefined) {
      for (let b: number = 0; b < list.length; ++b) {
        const other: number = list[b]!;
        const oVals = sampleValues[other]!;
        const oIdxs = sampleIndices[other]!;
        if (oVals.length !== vals.length) continue;
        const otherRows = samples[other]!.rows;
        let match: boolean = true;
        for (let m: number = 0; m < vals.length; ++m) {
          const k: number = idxs[m]!;
          if (k !== oIdxs[m] || vals[m] !== oVals[m]) {
            match = false;
            break;
          }
          const a: ISampledRow = rows[k]!;
          const c: ISampledRow = otherRows[k]!;
          if (
            a.part !== c.part ||
            a.pair !== c.pair ||
            a.least !== c.least ||
            a.tolerance !== c.tolerance
          ) {
            match = false;
            break;
          }
        }
        if (match) {
          duplicate = true;
          break;
        }
      }
    }
    if (duplicate) continue;
    if (list === undefined) {
      list = [];
      buckets.set(key, list);
    }
    list.push(i);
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
    const aVals = sampleValues[i]!;
    const aIdxs = sampleIndices[i]!;
    let limit: number = 0;
    for (let m: number = 0; m < aIdxs.length; ++m) {
      const k: number = aIdxs[m]!;
      const row: ISampledRow = a[k]!;
      const x: number = (aVals[m]! - row.least) / row.tolerance;
      const span: number = Math.max(high[k]! - x, x - low[k]!);
      limit += span * span;
    }
    if (limit <= best) continue;
    for (let right: number = left + 1; right < distinct.length; ++right) {
      const j: number = distinct[right]!;
      const reach: number = radii[i]! + radii[j]!;
      if (reach * reach <= best) continue;
      const b = samples[j]!.rows;
      const bVals = sampleValues[j]!;
      const bIdxs = sampleIndices[j]!;
      let squared: number = 0;
      let pa: number = 0;
      let pb: number = 0;
      while (pa < aIdxs.length && pb < bIdxs.length) {
        const ka: number = aIdxs[pa]!;
        const kb: number = bIdxs[pb]!;
        if (ka < kb) {
          ++pa;
        } else if (kb < ka) {
          ++pb;
        } else {
          if (same(a[ka]!, b[kb]!)) {
            const d: number = (aVals[pa]! - bVals[pb]!) / a[ka]!.tolerance;
            squared += d * d;
          }
          ++pa;
          ++pb;
        }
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
