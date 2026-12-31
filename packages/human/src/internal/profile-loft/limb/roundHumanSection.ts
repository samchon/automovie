import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanSectionResponse } from "./IHumanSectionResponse";

// Normalize only positive ratios large enough to affect a radius.
// DataView specifies byte order even on a big-endian host.
const WORD: DataView = new DataView(new ArrayBuffer(8));
const LN2: number = Math.LN2;
const INV_LN2_64: number = 64 / LN2;
const LN2_OVER_64: number = LN2 / 64;

const LN_CENTER_INV: Float64Array = new Float64Array(64);
const LN_CENTER_VAL: Float64Array = new Float64Array(64);
const EXP_FRAC: Float64Array = new Float64Array(65);
const POW2_NEG: Float64Array = new Float64Array(64);

(() => {
  for (let k: number = 0; k < 64; ++k) {
    const center: number = 1 + (k + 0.5) / 64;
    LN_CENTER_INV[k] = 1 / center;
    LN_CENTER_VAL[k] = AutoMovieGeometryMath.log(center);
  }
  const step: number = AutoMovieGeometryMath.exp(-LN2_OVER_64);
  EXP_FRAC[0] = 1;
  for (let j: number = 1; j <= 64; ++j) EXP_FRAC[j] = EXP_FRAC[j - 1]! * step;
  POW2_NEG[0] = 1;
  for (let q: number = 1; q < 64; ++q) POW2_NEG[q] = POW2_NEG[q - 1]! * 0.5;
})();

/** On the reduced interval |r| <= 1/128 the seventh-order remainder is below 3e-16. */
function fastLn(x: number): number {
  WORD.setFloat64(0, x);
  const hi: number = WORD.getUint32(0);
  const exp: number = ((hi >>> 20) & 0x7ff) - 1023;
  const idx: number = (hi >>> 14) & 63;
  // Normalize mantissa to [1, 2) by setting exponent bits to 1023.
  WORD.setUint32(0, (hi & 0x000fffff) | 0x3ff00000);
  const m: number = WORD.getFloat64(0);
  const r: number = m * LN_CENTER_INV[idx]! - 1;
  const poly: number = r * (1 + r * (-0.5 + r * (1 / 3 + r * (-0.25 + r * (0.2 - r / 6)))));
  return exp * LN2 + LN_CENTER_VAL[idx]! + poly;
}

/** The residual exponent is within ln(2)/128. Beyond 44 the omitted term is below 8e-20. */
function fastExpNeg(x: number): number {
  if (x <= 0) return 1;
  if (x >= 44) return 0;
  const n: number = Math.round(x * INV_LN2_64);
  const q: number = n >>> 6;
  if (q >= 64) return 0;
  const j: number = n & 63;
  const r: number = x - n * LN2_OVER_64;
  const poly: number = 1 - r * (1 - r * (0.5 - r * (1 / 6 - r * (1 / 24 - r / 120))));
  return POW2_NEG[q]! * EXP_FRAC[j]! * poly;
}

/**
 * Outline of a section whose corners stand out of its ellipse by a share, or in where the share is negative.
 *
 * A section that stands out is a superellipse. It fills the corners of its box and never passes the box, so a
 * calliper reads the breadth and the depth of the axes however square the section is. One that stands in falls away
 * from its ellipse by a smooth wave, for such a superellipse would have an edge on each axis. The wave is deepest where
 * both axes count alike, so a broad and shallow section is the narrow one drawn out to the side.
 *
 * @param square The share where both axes count alike. The corner of the box stands out by 0.414, which no section reaches.
 * @param derivative Read the derivative with respect to that share, from the positive side at zero.
 * @returns Radius from the middle, for the cosine of a direction over the half breadth and its sine over the half depth on
 *   that side.
 */
export function roundHumanSection(
  square: number,
  derivative: boolean = false,
  response?: IHumanSectionResponse,
): (
  across: number,
  ahead: number,
) => number {
  if (square === 0 && !derivative) return (across, ahead) => 1 / Math.sqrt(across * across + ahead * ahead);
  if (square < 0) return (across, ahead) => {
    const x: number = across * across;
    const y: number = ahead * ahead;
    const sum: number = x + y;
    if (!derivative) return (1 + 4 * square * x * y / (sum * sum)) / Math.sqrt(sum);
    const wave = 4 * x * y / (sum * sum);
    const root = Math.sqrt(sum);
    if (response) {
      response.radius = (1 + square * wave) / root;
      const share = x / sum;
      response.horizontal = share + 2 * square * wave * (2 * share - 1) / (1 + square * wave);
    }
    return wave / root;
  };
  // For u = min(x,y)/max(x,y), the normalized radius is
  // (1 + u^p)^(-1/p). Evaluate the requested exponent directly so
  // fitting and drawing share the same law even near the box limit.
  const power: number = 1 / (0.5 - AutoMovieGeometryMath.log(1 + square) / LN2);
  const invPower: number = 1 / power;
  if (derivative) {
    const scale: number = 1 / ((1 + square) * LN2);
    // Differentiate log(r) with q = u^p. On an axis q log(q)
    // tends to zero. Beyond 44 its magnitude is below 4e-18.
    return (across, ahead) => {
      const x: number = Math.abs(across);
      const y: number = Math.abs(ahead);
      const high: number = Math.max(x, y);
      const u: number = Math.min(x, y) / high;
      if (u === 1) {
        if (response) {
          response.radius = (1 + square) / (Math.SQRT2 * high);
          response.horizontal = 0.5;
        }
        return 1 / (Math.SQRT2 * high);
      }
      const negativeLog: number = u <= 2e-10 ? Infinity : -power * fastLn(u);
      if (negativeLog >= 44) {
        if (response) {
          response.radius = 1 / high;
          response.horizontal = x > y ? 1 : 0;
        }
        return 0;
      }
      const q: number = fastExpNeg(negativeLog);
      const log: number = fastLn(1 + q);
      const factor = fastExpNeg(log * invPower);
      if (response) {
        response.radius = factor / high;
        response.horizontal = (x > y ? 1 : q) / (1 + q);
      }
      return scale * factor * (log + negativeLog * q / (1 + q)) / high;
    };
  }
  // For p >= 2, u <= exp(-22) implies u^p <= exp(-44).
  // Outside the physical range retain the caller's signed power law.
  if (power < 2) return (across, ahead) => {
    const high: number = Math.max(Math.abs(across), Math.abs(ahead));
    const u: number = Math.min(Math.abs(across), Math.abs(ahead)) / high;
    return 1 / (high * AutoMovieGeometryMath.pow(1 + AutoMovieGeometryMath.pow(u, power), invPower));
  };
  return (across, ahead) => {
    const x: number = across < 0 ? -across : across;
    const y: number = ahead < 0 ? -ahead : ahead;
    const high: number = x >= y ? x : y;
    const low: number = x >= y ? y : x;
    if (low === 0) return 1 / high;
    const u: number = low / high;
    if (u <= 2e-10) return 1 / high;
    if (u === 1) return (1 + square) / (Math.SQRT2 * high);
    const pLnU: number = -power * fastLn(u);
    if (pLnU >= 44) return 1 / high;
    return fastExpNeg(fastLn(1 + fastExpNeg(pLnU)) * invPower) / high;
  };
}
