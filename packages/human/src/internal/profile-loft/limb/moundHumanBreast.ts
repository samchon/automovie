import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanBreastBase } from "./IHumanBreastBase";

const POW_STEPS: number = 128;
const EXP_STEPS: number = 64;
const EXP_MAX: number = 16;

function makePowTable(p: number): { readonly f: Float64Array; readonly m: Float64Array } {
  const f: Float64Array = new Float64Array(POW_STEPS + 1);
  const m: Float64Array = new Float64Array(POW_STEPS + 1);
  const invN: number = 1 / POW_STEPS;
  for (let i: number = 0; i <= POW_STEPS; ++i) {
    const t: number = i * invN;
    f[i] = AutoMovieGeometryMath.pow(t, p);
    // Exact derivative p * t^(p - 1) scaled to grid-index units (invN).
    m[i] = i === 0 ? 0 : p * AutoMovieGeometryMath.pow(t, p - 1) * invN;
  }
  return { f, m };
}

const POW_21 = makePowTable(2.1);
const POW_265 = makePowTable(2.65);

function evalPowTable(table: { readonly f: Float64Array; readonly m: Float64Array }, u: number): number {
  const s: number = u * POW_STEPS;
  const i: number = s >= POW_STEPS ? POW_STEPS - 1 : s | 0;
  const t: number = s - i;
  const t2: number = t * t;
  const t3: number = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * table.f[i]!
    + (t3 - 2 * t2 + t) * table.m[i]!
    + (-2 * t3 + 3 * t2) * table.f[i + 1]!
    + (t3 - t2) * table.m[i + 1]!;
}

const EXP_NEG_TABLE: Float64Array = (() => {
  const n: number = EXP_MAX * EXP_STEPS + 1;
  const t: Float64Array = new Float64Array(n);
  const step: number = AutoMovieGeometryMath.exp(-1 / EXP_STEPS);
  t[0] = 1;
  for (let i: number = 1; i < n; ++i) t[i] = t[i - 1]! * step;
  return t;
})();

function fastExpNeg(x: number): number {
  if (x <= 0) return 1;
  if (x >= EXP_MAX) return 0;
  const s: number = x * EXP_STEPS;
  const k: number = s | 0;
  const r: number = (k - s) / EXP_STEPS;
  return EXP_NEG_TABLE[k]! * (1 + r * (1 + r * (0.5 + r * (1 / 6))));
}

/**
 * Share of the breast's projection at a point of the chest: 1 at the foremost
 * point and 0 from the edge of the base on.
 *
 * Only the lower border is a fold (exponent 2). The other three margins run out of the
 * chest wall with higher exponents so none ends in a sharp circle. At the center, all
 * quadrants share the same horizontal and vertical second derivatives (`-2 cX` and `-2 cY`),
 * giving a C2-smooth apex while keeping the lower pole fuller and the upper pole hollow.
 *
 * ESTIMATE for adult women of every size: the exponents are 2.1 to the side, 2.65 to the
 * median and 4.0 upwards, with lower curvature ceiling `1.15 / fold^2`. Fast horizontal
 * decay keeps close-set breasts from raising a medial crest over the sternum while
 * preserving matched central curvatures across all quadrants.
 *
 * @param across Way round the chest from the foremost point towards the median, in the unit of `half`.
 * @param up Way up the chest from the foremost point, in the unit of `fold` and `upper`.
 * @param inner Half width towards the median, where it differs from that to the side.
 * @reference Mallucci & Branford (2012), "Concepts in aesthetic breast dimensions: analysis of the ideal breast", J Plast Reconstr Aesthet Surg 65:8-16.
 */
export function moundHumanBreast(
  { half, fold, upper, fullness: observed }: IHumanBreastBase,
  across: number,
  up: number,
  inner: number = half,
): number {
  const xSpan: number = across > 0 ? inner : half;
  const x: number = across / xSpan;
  if (up === 0) {
    const off: number = x * x;
    if (off >= 1) return 0;
    if (off === 0) return 1;
    const medial: boolean = x > 0;
    const beside: number = medial ? 2.65 : 2.1;
    const cX: number = 0.5 * (2.1 / (half * half) + 2.65 / (inner * inner));
    const k: number = beside - cX * xSpan * xSpan;
    const rest: number = 1 - off;
    const fx: number = fastExpNeg(14 * off);
    const fullness: number = 1 + k * off * fx;
    return evalPowTable(medial ? POW_265 : POW_21, rest) * fullness;
  }
  const y: number = up / (up < 0 ? fold : upper);
  const off: number = x * x + y * y;
  if (off >= 1) return 0;
  if (off === 0) return 1;
  /** 1 straight up or down, 0 to the sides. */
  const focus: number = (y * y) / off;
  const focus2: number = focus * focus;
  const beside: number = x > 0 ? 2.65 : 2.1;
  const power: number = beside + ((y < 0 ? 2 : 4) - beside) * focus2;
  const cX: number = 0.5 * (2.1 / (half * half) + 2.65 / (inner * inner));
  const cY: number = Math.min(1.15 / (fold * fold), 4 / (upper * upper));
  const k: number = power - (cX * across * across + cY * up * up) / off;
  const rest: number = 1 - off;
  const fx: number = fastExpNeg(14 * off);
  const fy: number = y < 0 ? 1 + 0.4 * off : 1 - 0.5 * off;
  const fade: number = fx * (1 - focus2) + fy * focus2;
  const fullness: number = 1 + k * off * fade;
  const profile = AutoMovieGeometryMath.pow(rest, power) * fullness;
  if (y <= 0 || observed === undefined) return profile;
  // Change only the upper pole. Fade the observation and its first
  // two derivatives at the tape and at the elliptical attachment.
  const span = 1 - x * x;
  const t = y / Math.sqrt(span);
  const weight = 4 * t * (1 - t);
  const centre = observed / 100 * span * span * span;
  return profile + weight * weight * weight * (centre - profile);
}

export namespace moundHumanBreast {
  /** Partial derivatives of the horizontal profile, per degree of
   * offset and per degree of medial span. Use the same cubic pieces
   * and exponent reduction as the drawn mound, including the join
   * where the two profiles share their second derivative. */
  export function slopeZero(
    half: number, inner: number, across: number,
  ): readonly [offset: number, span: number] {
    const medial = across > 0;
    const width = medial ? inner : half;
    const x = across / width;
    const off = x * x;
    if (off >= 1 || off === 0) return [0, 0];
    const table = medial ? POW_265 : POW_21;
    const sample = (1 - off) * POW_STEPS;
    const i = Math.min(POW_STEPS - 1, Math.floor(sample));
    const t = sample - i;
    const value = evalPowTable(table, 1 - off);
    const slope = POW_STEPS * (6 * t * (1 - t) * (table.f[i + 1]! - table.f[i]!) +
      (3 * t * t - 4 * t + 1) * table.m[i]! + t * (3 * t - 2) * table.m[i + 1]!);
    const sampleX = 14 * off * EXP_STEPS;
    const index = Math.floor(sampleX);
    const r = (index - sampleX) / EXP_STEPS;
    const fx = fastExpNeg(14 * off);
    const fall = -14 * EXP_NEG_TABLE[index]! * (1 + r * (1 + r / 2));
    const curvature = 0.5 * (2.1 / (half * half) + 2.65 / (inner * inner));
    const k = (medial ? 2.65 : 2.1) - curvature * width * width;
    const dk = 2.65 * width * width / (inner * inner * inner) - (medial ? 2 * curvature * width : 0);
    const rate = value * k * (fx + off * fall) - slope * (1 + k * off * fx);
    return [2 * x * rate / width, value * dk * off * fx - (medial ? 2 * off * rate / width : 0)];
  }

  /**
   * Prepare a hoisted `up === 0` evaluator for fixed `(half, inner)` widths, matching
   * `moundHumanBreast({ half, fold, upper }, across, 0, inner)` bit-identically without
   * recomputing `cX` or branch parameters per degree.
   */
  export function prepareZero(
    half: number,
    inner: number = half,
  ): (across: number) => number {
    const cX: number = 0.5 * (2.1 / (half * half) + 2.65 / (inner * inner));
    const kMed: number = 2.65 - cX * inner * inner;
    const kLat: number = 2.1 - cX * half * half;
    return (across: number): number => {
      const medial: boolean = across > 0;
      const x: number = across / (medial ? inner : half);
      const off: number = x * x;
      if (off >= 1) return 0;
      if (off === 0) return 1;
      const rest: number = 1 - off;
      const fx: number = fastExpNeg(14 * off);
      const fullness: number = 1 + (medial ? kMed : kLat) * off * fx;
      return evalPowTable(medial ? POW_265 : POW_21, rest) * fullness;
    };
  }
}
