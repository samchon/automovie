import type {
  IAutoMovieGeometryRealization,
} from "../../geometry/construction/IAutoMovieGeometryRealization";


/**
 * Resample a face's draw-grid phases to a deterministic target count while
 * preserving strict monotonicity, `gridSolidMesh`'s half-period gap limit,
 * exact `0` and `pi` meridians on periodic faces, and exact bilateral
 * reflection symmetry (`phi[N - k] === period - phi[k]`) whenever the phase
 * density is symmetric across `0` and `pi`.
 *
 * Non-periodic faces keep their exact start and end phases with uniform
 * interior spacing.
 */
export function resampleConstructionFacePhases(
  existing: readonly number[],
  period: number | undefined,
  count: number,
  phaseWindows?: readonly IAutoMovieGeometryRealization.IFacePhaseWindow[],
): number[] {
  if (period === undefined) {
    const start: number = existing[0]!;
    const end: number = existing[existing.length - 1]!;
    const out: number[] = new Array<number>(count);
    for (let k: number = 0; k < count; ++k)
      out[k] =
        k === count - 1 ? end : start + ((end - start) * k) / (count - 1);
    return out;
  }

  if (phaseWindows === undefined || phaseWindows.length === 0) {
    const out: number[] = new Array<number>(count);
    for (let k: number = 0; k < count; ++k) out[k] = (period * k) / count;
    return out;
  }

  const totalBins: number = 2 * HALF_BINS;
  const binWidth: number = period / totalBins;
  const weights: Float64Array = new Float64Array(totalBins);
  weights.fill(1);
  for (let b: number = 0; b < totalBins; ++b) {
    const mid: number = (b + 0.5) * binWidth;
    let best: number = 1;
    for (const pw of phaseWindows) {
      if (coversPeriodic(mid, pw.start, pw.end, period))
        best = Math.max(best, pw.weight);
    }
    weights[b] = best;
  }

  // Detect bilateral symmetry across 0 / half-period so symmetric windows
  // guarantee exact mirrored phases (phi[N - k] === period - phi[k]) and exact
  // half-period meridian at index N / 2.
  let symmetric: boolean = true;
  for (let b: number = 0; b < HALF_BINS; ++b) {
    const left: number = weights[b]!;
    const right: number = weights[totalBins - 1 - b]!;
    if (left !== right) {
      symmetric = false;
      break;
    }
  }

  const halfCount: number = count / 2;
  const halfPeriod: number = period / 2;
  const out: number[] = new Array<number>(count);
  const firstHalf: number[] = invertCdf(
    weights,
    0,
    HALF_BINS,
    halfPeriod,
    halfCount,
  );
  out[0] = 0;
  out[halfCount] = halfPeriod;
  if (symmetric) {
    for (let k: number = 1; k < halfCount; ++k) {
      const phi: number = firstHalf[k]!;
      out[k] = phi;
      out[count - k] = period - phi;
    }
    return enforceMaxGap(out, period, true);
  }

  // Integrate each half-period [0, pi) and [pi, 2*pi) independently so both
  // 0 and pi stay exact meridians even under asymmetric phase windows.
  const secondHalf: number[] = invertCdf(
    weights,
    HALF_BINS,
    HALF_BINS,
    halfPeriod,
    halfCount,
  );
  for (let k: number = 1; k < halfCount; ++k) {
    out[k] = firstHalf[k]!;
    out[halfCount + k] = halfPeriod + secondHalf[k]!;
  }
  return enforceMaxGap(out, period, false);
}

/** Number of fine integration bins per half-period for weighted phase placement. */
const HALF_BINS: number = 128;

/** Check whether a midpoint angle lies inside a possibly-wrapped periodic window. */
function coversPeriodic(
  angle: number,
  start: number,
  end: number,
  period: number,
): boolean {
  const width: number = end - start;
  if (width >= period) return true;
  let shifted: number = (angle - start) % period;
  if (shifted < 0) shifted += period;
  return shifted <= width;
}

/** Invert a piecewise-constant bin density into `segments` equal-mass steps on `[0, span)`. */
function invertCdf(
  weights: Float64Array,
  offset: number,
  bins: number,
  span: number,
  segments: number,
): number[] {
  const step: number = span / bins;
  let total: number = 0;
  for (let b: number = 0; b < bins; ++b) total += weights[offset + b]!;
  const out: number[] = new Array<number>(segments);
  out[0] = 0;
  let accum: number = 0;
  let b: number = 0;
  for (let k: number = 1; k < segments; ++k) {
    const target: number = (total * k) / segments;
    while (b + 1 < bins && accum + weights[offset + b]! < target) {
      accum += weights[offset + b]!;
      ++b;
    }
    const w: number = weights[offset + b]!;
    const frac: number = Math.max(0, Math.min(1, (target - accum) / w));
    out[k] = (b + frac) * step;
  }
  return out;
}

/**
 * Blend smoothly toward uniform phases only if an extreme weight ratio would
 * push any consecutive gap above `0.45 * period` (`gridSolidMesh` requires
 * `dv <= period / 2`).
 */
function enforceMaxGap(
  phases: number[],
  period: number,
  symmetric: boolean,
): number[] {
  const n: number = phases.length;
  const limit: number = 0.45 * period;
  let maxGap: number = 0;
  for (let k: number = 0; k < n; ++k) {
    const next: number = k + 1 < n ? phases[k + 1]! : phases[0]! + period;
    const gap: number = next - phases[k]!;
    if (gap > maxGap) maxGap = gap;
  }
  if (maxGap <= limit) return phases;
  const uniformGap: number = period / n;
  const blend: number = Math.min(
    1,
    (maxGap - limit) / Math.max(1e-12, maxGap - uniformGap),
  );
  const half: number = n / 2;
  if (symmetric) {
    for (let k: number = 1; k < half; ++k) {
      const uniform: number = (period * k) / n;
      const phi: number = phases[k]! + blend * (uniform - phases[k]!);
      phases[k] = phi;
      phases[n - k] = period - phi;
    }
    return phases;
  }
  for (let k: number = 1; k < n; ++k) {
    if (k === half) continue;
    const uniform: number = (period * k) / n;
    phases[k] = phases[k]! + blend * (uniform - phases[k]!);
  }
  return phases;
}
