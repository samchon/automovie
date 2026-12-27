import type { ICubicKnotWeights } from "./ICubicKnotWeights";
import type { ICubicKnots } from "./ICubicKnots";

/**
 * Prepare the C2 cubic through values at increasing knots.
 *
 * Open ends are natural. A period closes the curve from the last knot to the
 * first. At a corner and at a turn the curves of both sides end on their own, so
 * each leaves it with its own tangent. At a corner they end natural, without bend.
 * At a turn each ends as a parabola, so a side that runs straight or bends evenly keeps on so.
 */
export function prepareCubicKnots(
  knots: readonly number[],
  period?: number,
  corners: readonly number[] = [],
  turns: readonly number[] = [],
): ICubicKnots {
  const n: number = knots.length;
  const at = (i: number): number =>
    period === undefined
      ? knots[i]!
      : knots[((i % n) + n) % n]! + period * Math.floor(i / n);
  const wrap = (i: number): number => ((i % n) + n) % n;
  // Second derivatives at the knots as linear functions of the values.
  const system: Float64Array[] = Array.from(
    { length: n },
    () => new Float64Array(2 * n),
  );
  for (let i = 0; i < n; ++i) {
    const row: Float64Array = system[i]!;
    // A turn holds no bend of its own here. Between two of them the curve is straight.
    if (
      corners.includes(i) ||
      turns.includes(i) ||
      (period === undefined &&
      (i === 0 ||
      i === n - 1))
    ) {
      row[i] = 1;
      continue;
    }
    const before: number = at(i) - at(i - 1);
    const after: number = at(i + 1) - at(i);
    // A parabola bends at its turn as much as at the knot beside it.
    row[turns.includes(wrap(i - 1)) ? i : wrap(i - 1)]! += before;
    row[i]! += 2 * (before + after);
    row[turns.includes(wrap(i + 1)) ? i : wrap(i + 1)]! += after;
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
  const bend: Float64Array[] = system.map((row) => row.subarray(n));
  const beside = (side: 1 | -1): readonly Float64Array[] =>
    turns.length === 0
      ? bend
      : bend.map((own, i) => turns.includes(i) ? bend[wrap(i + side)]! : own);
  const starts: readonly Float64Array[] = beside(1);
  const ends: readonly Float64Array[] = beside(-1);
  const weigh = (
    places: readonly (readonly [number, number])[],
    derivatives = true,
  ): ICubicKnotWeights => {
    const value: Float64Array[] = [];
    const slope: Float64Array[] = [];
    for (const [i, b] of places) {
      const h: number = at(i + 1) - at(i);
      const a: number = 1 - b;
      const j: number = wrap(i + 1);
      const v: Float64Array = new Float64Array(n);
      const d: Float64Array | null = derivatives ? new Float64Array(n) : null;
      v[i]! += a;
      v[j]! += b;
      if (d) {
        d[i]! -= 1 / h;
        d[j]! += 1 / h;
      }
      for (let c = 0; c < n; ++c) {
        const left: number = starts[i]![c]!;
        const right: number = ends[j]![c]!;
        v[c]! -= a * b * ((1 + a) * left + (1 + b) * right) * h * h / 6;
        if (d)
          d[c]! += ((3 * b * b -
          1) * right -
          (3 * a * a -
          1) * left) * h / 6;
      }
      value.push(v);
      if (d) slope.push(d);
    }
    return { value, slope };
  };
  return { starts, ends, weigh };
}
