import { AutoMovieGeometryMath } from "@automovie/geometry";

interface ISkinTissue {
  readonly epidermisMm: number;
  readonly oxygenation: number;
}

interface ISkinReflectance {
  readonly rgb: readonly [number, number, number];
  readonly clipped: number;
}

/**
 * Linear sRGB reflectance of skin from its chromophore volume fractions.
 *
 * Absorption follows Donner and Jensen (2006, "A Spectral BSSRDF for Shading
 * Human Skin", Eurographics Symposium on Rendering, pp. 409-417) with Prahl's
 * haemoglobin extinction table (1999) and two-layer diffusion reflectance.
 *
 * @param melanin Epidermal melanin volume fraction.
 * @param eumelaninShare Eumelanin share of that melanin.
 * @param haemoglobin Dermal blood volume fraction.
 * @param tissue Thickness of the epidermis and oxygenation of the blood.
 */
export function humanSkinReflectance(
  melanin: number,
  eumelaninShare: number,
  haemoglobin: number,
  { epidermisMm, oxygenation }: ISkinTissue = DEFAULT_TISSUE,
): ISkinReflectance {
  const {
    eumelanin,
    pheomelanin,
    baseline: baseSpec,
    oxygenated,
    deoxygenated,
    scattering,
    weights,
  }: ISpectrum = SPECTRUM;
  const w0: Float64Array = weights[0];
  const w1: Float64Array = weights[1];
  const w2: Float64Array = weights[2];
  const oneMinusMelanin: number = 1 - melanin;
  const oneMinusEu: number = 1 - eumelaninShare;
  const oneMinusHb: number = 1 - haemoglobin;
  let s0: number = 0;
  let s1: number = 0;
  let s2: number = 0;
  const count: number = baseSpec.length;
  for (let i: number = 0; i < count; ++i) {
    const baseline: number = baseSpec[i]!;
    const scattered: number = scattering[i]!;
    let upper: number =
      melanin * (eumelaninShare * eumelanin[i]! +
        oneMinusEu * pheomelanin[i]!) +
      oneMinusMelanin * baseline;
    let lower: number = haemoglobin *
        (oxygenation * oxygenated[i]! + (1 - oxygenation) * deoxygenated[i]!) +
      oneMinusHb * baseline;
    upper = part(upper, scattered);
    lower = part(lower, 0.5 * scattered);
    const reflectance: number = (1 - SURFACE_REFLECTION) *
      leave(upper, scattered, lower, 0.5 * scattered, epidermisMm);
    s0 += reflectance * w0[i]!;
    s1 += reflectance * w1[i]!;
    s2 += reflectance * w2[i]!;
  }
  const r: number = Math.min(1, Math.max(0, s0));
  const g: number = Math.min(1, Math.max(0, s1));
  const b: number = Math.min(1, Math.max(0, s2));
  const clipped: number = Math.max(
    Math.abs(r - s0),
    Math.abs(g - s1),
    Math.abs(b - s2),
  );
  return { rgb: [r, g, b], clipped };
}

function leave(a: number, s: number, b: number, r: number, d: number): number {
  const t: number = a + s;
  const w: number = b + r;
  const upper: number = 1 / (3 * t);
  const lower: number = 1 / (3 * w);
  const k: number = Math.sqrt(a / upper);
  const m: number = Math.sqrt(b / lower);
  const passed: number = AutoMovieGeometryMath.exp(-t * d);
  const u: number = s / (a - upper * t * t);
  const v: number = (r * passed) / (b - lower * w * w);
  const rim: number = 2 * BOUNDARY * upper;
  const grown: number = AutoMovieGeometryMath.exp(k * d);
  const cosh: number = (grown + 1 / grown) / 2;
  const sinh: number = (grown - 1 / grown) / 2;
  const held: number = u * (1 + rim * t);
  const c1: number = rim * k * cosh + sinh;
  const c0: number = u * passed - held * cosh - v;
  const f1: number = upper * k * (rim * k * sinh + cosh);
  const f0: number = lower * w * v - upper * (held * k * sinh + u * t * passed);
  const q: number = -(f0 + lower * m * c0) / (f1 + lower * m * c1);
  return upper * (q * k - u * t);
}

function part(absorption: number, scattering: number): number {
  const pole: number = scattering / 2;
  return Math.abs(absorption - pole) < 1e-6 * pole
    ? pole * (1 + 1e-6)
    : absorption;
}

interface ISpectrum {
  readonly eumelanin: Float64Array;
  readonly pheomelanin: Float64Array;
  readonly baseline: Float64Array;
  readonly oxygenated: Float64Array;
  readonly deoxygenated: Float64Array;
  readonly scattering: Float64Array;
  readonly weights: readonly [Float64Array, Float64Array, Float64Array];
}

const DEFAULT_TISSUE: ISkinTissue = { epidermisMm: 0.1, oxygenation: 0.75 };
const SURFACE_IOR: number = 1.4;
const SURFACE_REFLECTION: number = ((SURFACE_IOR - 1) / (SURFACE_IOR + 1)) * ((SURFACE_IOR - 1) / (SURFACE_IOR + 1));
const INSIDE: number = -1.44 / (SURFACE_IOR * SURFACE_IOR) + 0.71 / SURFACE_IOR + 0.668 + 0.0636 * SURFACE_IOR;
const BOUNDARY: number = (1 + INSIDE) / (1 - INSIDE);

const OXY: readonly number[] = [
  266232, 466840, 480360, 246072, 102580, 62816, 44480, 33209.2, 26629.2,
  23684.4, 20932.8, 20035.2, 24202.4, 39956.8, 53236, 43016, 32613.2, 44496,
  50104, 14400.8, 3200, 1506, 942, 610, 442, 368, 319.6, 294, 277.6, 276, 290,
];

const DEOXY: readonly number[] = [
  223296, 303956, 407560, 528600, 413280, 103292, 23388.8, 16156.4, 14550,
  16684, 20862, 25773.6, 31589.6, 39036.4, 46592, 53412, 53788, 45072, 37020,
  28324.4, 14677.2, 9443.6, 6509.6, 5148.8, 4345.2, 3750.12, 3226.56, 2795.12,
  2407.92, 2051.96, 1794.28,
];

const D65: readonly number[] = [
  82.7549, 91.486, 93.4318, 86.6823, 104.865, 117.008, 117.812, 114.861,
  115.923, 108.811, 109.354, 107.802, 104.79, 107.689, 104.405, 104.046, 100,
  96.3342, 95.788, 88.6856, 90.0062, 89.5991, 87.6987, 83.2886, 83.6992,
  80.0268, 80.2146, 82.2778, 78.2842, 69.7213, 71.6091,
];

const SRGB: readonly (readonly [number, number, number])[] = [
  [3.2406, -1.5372, -0.4986],
  [-0.9689, 1.8758, 0.0415],
  [0.0557, -0.204, 1.057],
];

const SPECTRUM: ISpectrum = prepareSpectrum();

function prepareSpectrum(): ISpectrum {
  const count: number = D65.length;
  const eumelanin: Float64Array = new Float64Array(count);
  const pheomelanin: Float64Array = new Float64Array(count);
  const baseline: Float64Array = new Float64Array(count);
  const oxygenated: Float64Array = new Float64Array(count);
  const deoxygenated: Float64Array = new Float64Array(count);
  const scattering: Float64Array = new Float64Array(count);
  const weights: [Float64Array, Float64Array, Float64Array] = [
    new Float64Array(count),
    new Float64Array(count),
    new Float64Array(count),
  ];
  const totals: [number, number, number] = [0, 0, 0];
  const held: number = (0.1 * Math.LN10 * 150) / 64500;
  for (let i: number = 0; i < count; ++i) {
    const lambda: number = 400 + 10 * i;
    eumelanin[i] = 6.6e10 * AutoMovieGeometryMath.pow(lambda, -3.33);
    pheomelanin[i] = 2.9e14 * AutoMovieGeometryMath.pow(lambda, -4.75);
    baseline[i] =
      0.0244 + 8.53 * AutoMovieGeometryMath.exp(-(lambda - 154) / 66.2);
    oxygenated[i] = held * OXY[i]!;
    deoxygenated[i] = held * DEOXY[i]!;
    scattering[i] =
      14.74 * AutoMovieGeometryMath.pow(lambda, -0.22) +
      2.2e11 * AutoMovieGeometryMath.pow(lambda, -4);
    const x: number =
      1.056 * lobe(lambda, 599.8, 37.9, 31.0) +
      0.362 * lobe(lambda, 442.0, 16.0, 26.7) -
      0.065 * lobe(lambda, 501.1, 20.4, 26.2);
    const y: number =
      0.821 * lobe(lambda, 568.8, 46.9, 40.5) +
      0.286 * lobe(lambda, 530.9, 16.3, 31.1);
    const z: number =
      1.217 * lobe(lambda, 437.0, 11.8, 36.0) +
      0.681 * lobe(lambda, 459.0, 26.0, 13.8);
    for (let c: number = 0; c < 3; ++c) {
      const row: readonly [number, number, number] = SRGB[c]!;
      const value: number = D65[i]! * (row[0] * x + row[1] * y + row[2] * z);
      weights[c]![i] = value;
      totals[c] = totals[c]! + value;
    }
  }
  for (let c: number = 0; c < 3; ++c) {
    const channel: Float64Array = weights[c]!;
    for (let i: number = 0; i < count; ++i)
      channel[i] = channel[i]! / totals[c]!;
  }
  return {
    eumelanin,
    pheomelanin,
    baseline,
    oxygenated,
    deoxygenated,
    scattering,
    weights,
  };
}

function lobe(
  lambda: number,
  mean: number,
  below: number,
  above: number,
): number {
  const away: number = (lambda - mean) / (lambda < mean ? below : above);
  return AutoMovieGeometryMath.exp(-0.5 * away * away);
}
