import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

/**
 * The eased roll's angle and its first two derivatives along the station
 * (`IRoll.eases`).
 *
 * All per-span geometry (`lengths`, `slopes`, `endStarts`, `halfStarts`,
 * `startLifts`, `endLifts`) and knot/value/ease snapshots are precomputed once
 * at prepare time so each call to the returned station reader performs only an
 * `O(log N)` binary search and scalar polynomial evaluation with zero array
 * allocations or repeated span-slope derivation.
 */
export function humanConicLoftEased(
  roll: IAutoMovieHumanConicLoft.IRoll,
): (station: number) => [number, number, number] {
  const { knots, values }: IAutoMovieHumanConicLoft.IRoll = roll;
  const eases: number[] | undefined = roll.eases;
  const count: number = knots.length;
  if (
    eases === undefined ||
    eases.length !== count ||
    values.length !== count ||
    count < 2
  )
    throw new Error(
      "roll: an eased roll needs one value and one ease per knot, at least two knots",
    );

  const spanCount: number = count - 1;
  const knotTable: Float64Array = new Float64Array(count);
  const valueTable: Float64Array = new Float64Array(count);
  const easeTable: Float64Array = new Float64Array(count);
  for (let i: number = 0; i < count; ++i) {
    knotTable[i] = knots[i]!;
    valueTable[i] = values[i]!;
    easeTable[i] = eases[i]!;
  }

  const lengths: Float64Array = new Float64Array(spanCount);
  const slopes: Float64Array = new Float64Array(spanCount);
  const endStarts: Float64Array = new Float64Array(spanCount);
  const halfStarts: Float64Array = new Float64Array(spanCount);
  const startLifts: Float64Array = new Float64Array(spanCount);
  const endLifts: Float64Array = new Float64Array(spanCount);
  const flatSpans: Uint8Array = new Uint8Array(spanCount);

  for (let i: number = 0; i < spanCount; ++i) {
    const k0: number = knotTable[i]!;
    const k1: number = knotTable[i + 1]!;
    if (k1 <= k0) throw new Error("roll: the knots must increase");
    const start: number = easeTable[i]!;
    const end: number = easeTable[i + 1]!;
    const v0: number = valueTable[i]!;
    const v1: number = valueTable[i + 1]!;
    const length: number = k1 - k0;
    // Placement holds the material angle across a turn. Its represented
    // endpoint difference can round below the sum of the two inactive eases.
    if (start < 0 || end < 0 || (v0 !== v1 && start + end > length))
      throw new Error(
        "roll: the eases of the stretch from " +
          k0 +
          " to " +
          k1 +
          " mm are negative or longer than it",
      );
    lengths[i] = length;
    if (v0 === v1) {
      flatSpans[i] = 1;
    } else {
      const m: number = (v1 - v0) / (length - (start + end) / 2);
      slopes[i] = m;
      endStarts[i] = length - end;
      halfStarts[i] = start / 2;
      startLifts[i] = m * start;
      endLifts[i] = m * end;
    }
  }

  // The quintic smoothstep, its integral from 0 and its derivative, at a share of its window.
  function step(t: number): number {
    return t * t * t * (10 + t * (-15 + 6 * t));
  }
  function lift(t: number): number {
    return t * t * t * t * (2.5 + t * (-3 + t));
  }
  function rate(t: number): number {
    return 30 * t * t * (1 - t) * (1 - t);
  }

  const firstKnot: number = knotTable[0]!;
  const lastKnot: number = knotTable[spanCount]!;
  const firstValue: number = valueTable[0]!;
  const lastValue: number = valueTable[spanCount]!;
  const lastSpan: number = spanCount - 1;

  return (station: number): [number, number, number] => {
    if (station <= firstKnot) return [firstValue, 0, 0];
    if (station >= lastKnot) return [lastValue, 0, 0];
    let lo: number = 0;
    let hi: number = lastSpan;
    while (lo < hi) {
      const mid: number = lo + Math.floor((hi - lo) / 2);
      if (station > knotTable[mid + 1]!) lo = mid + 1;
      else hi = mid;
    }
    const i: number = lo;
    const from: number = valueTable[i]!;
    if (flatSpans[i] === 1) return [from, 0, 0];
    const m: number = slopes[i]!;
    const a: number = easeTable[i]!;
    const x: number = station - knotTable[i]!;
    if (x < a) {
      const u: number = x / a;
      return [
        from + startLifts[i]! * lift(u),
        m * step(u),
        (m * rate(u)) / a,
      ];
    }
    if (x <= endStarts[i]!) return [from + m * (x - halfStarts[i]!), m, 0];
    const b: number = easeTable[i + 1]!;
    const t: number = (lengths[i]! - x) / b;
    return [
      valueTable[i + 1]! - endLifts[i]! * lift(t),
      m * step(t),
      (-m * rate(t)) / b,
    ];
  };
}
