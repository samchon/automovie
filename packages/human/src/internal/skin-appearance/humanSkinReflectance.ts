import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IHumanSkinReflectance } from "./IHumanSkinReflectance";

/**
 * Linear sRGB diffuse albedo of skin from its chromophore volume fractions.
 *
 * Absorption follows Donner and Jensen (2006, "A Spectral BSSRDF for Shading
 * Human Skin", Eurographics Symposium on Rendering, pp. 409-417), in 1/mm
 * with the wavelength in nm: eumelanin `6.6e10 l^-3.33`, pheomelanin
 * `2.9e14 l^-4.75` and the bloodless baseline
 * `0.0244 + 8.53 exp(-(l - 154) / 66.2)`. The dermis holds whole blood at
 * 150 g/L and their fixed 75 percent oxygenation. Its extinction comes from
 * Prahl's molar coefficients ("Optical Absorption of Hemoglobin", Oregon
 * Medical Laser Center, 1999), interpolated log-linearly between tabulated
 * wavelengths. Reduced scattering is their Mie and Rayleigh fit
 * `14.74 l^-0.22 + 2.2e11 l^-4`, halved in the dermis. A carotenoid band at
 * 465 nm stands in for the yellow pigment the two-chromophore model omits.
 *
 * Reflectance per wavelength replaces the paper's multipole with a two-layer
 * approximation. The semi-infinite dermis returns its Kubelka-Munk value
 * `1 + k - sqrt(k^2 + 2k)` with `k = K / S`, using the diffusion
 * correspondence `K = 2 mu_a` and `S = 3 mu_s' / 4`. Light crosses the 60 um
 * epidermis of Jacques (1998, "Skin Optics", Oregon Medical Laser Center
 * News) twice. The stratum corneum returns a melanin-free 3 percent.
 *
 * The CIE D65 illuminant weights the spectrum at 10 nm from 400 to 700 nm.
 * The CIE 1931 2 degree observer uses the multi-lobe fit of Wyman, Sloan and
 * Shirley (2013, JCGT 2(2):1-11). The IEC 61966-2-1 matrix converts XYZ to
 * linear sRGB. Each channel is divided by a perfect white reflector's value,
 * a von Kries adaptation in sRGB primaries, so white maps to exactly one.
 * Channels are then clipped to `[0, 1]` and the clip is reported.
 *
 * Mixtures are evaluated directly, without a lookup table. Discretization and
 * the observer fit are the only numerical approximations of the stated model.
 * No measured skin colour or multipole result was compared, so the model's
 * error against real skin is unknown. Melanin at zero makes the eumelanin
 * share exactly irrelevant. Callers admit the parameter domains.
 *
 * @param melanin Epidermal melanin volume fraction.
 * @param eumelaninShare Eumelanin share of that melanin.
 * @param haemoglobin Dermal blood volume fraction.
 */
export function humanSkinReflectance(
  melanin: number,
  eumelaninShare: number,
  haemoglobin: number,
): IHumanSkinReflectance {
  const {
    eumelanin,
    pheomelanin,
    baseline: baseSpec,
    blood,
    scattering,
    carotenoid,
    weights,
  }: ISpectrum = SPECTRUM;
  const w0: Float64Array = weights[0];
  const w1: Float64Array = weights[1];
  const w2: Float64Array = weights[2];
  const oneMinusMelanin: number = 1 - melanin;
  const oneMinusEu: number = 1 - eumelaninShare;
  const oneMinusHb: number = 1 - haemoglobin;
  const twoEpidermis: number = -2 * EPIDERMIS;
  const oneMinusCorneum: number = 1 - CORNEUM;
  let s0: number = 0;
  let s1: number = 0;
  let s2: number = 0;
  const count: number = baseSpec.length;
  for (let i: number = 0; i < count; ++i) {
    const baseline: number = baseSpec[i]!;
    const epidermis: number =
      melanin * (eumelaninShare * eumelanin[i]! + oneMinusEu * pheomelanin[i]!) +
      oneMinusMelanin * baseline +
      carotenoid[i]!;
    const dermis: number = haemoglobin * blood[i]! + oneMinusHb * baseline;
    const k: number = ((8 / 3) * dermis) / scattering[i]!;
    const deep: number = 1 + k - Math.sqrt(k * k + 2 * k);
    const reflectance: number =
      CORNEUM + oneMinusCorneum * Math.exp(twoEpidermis * epidermis) * deep;
    s0 += reflectance * w0[i]!;
    s1 += reflectance * w1[i]!;
    s2 += reflectance * w2[i]!;
  }
  const r: number = Math.min(1, Math.max(0, s0));
  const g: number = Math.min(1, Math.max(0, s1));
  const b: number = Math.min(1, Math.max(0, s2));
  const clipped: number = Math.max(Math.abs(r - s0), Math.abs(g - s1), Math.abs(b - s2));
  return { rgb: [r, g, b], clipped };
}

/** Per-wavelength absorption, scattering and normalized channel weights. */
interface ISpectrum {
  readonly eumelanin: Float64Array;
  readonly pheomelanin: Float64Array;
  readonly baseline: Float64Array;
  readonly blood: Float64Array;
  readonly scattering: Float64Array;
  readonly carotenoid: Float64Array;
  readonly weights: readonly [Float64Array, Float64Array, Float64Array];
}

/** Source: epidermis thickness in mm (Jacques 1998). */
const EPIDERMIS: number = 0.06;

/** Own: melanin-free reflectance of the stratum corneum, a convention. */
const CORNEUM: number = 0.03;

/** Source: blood oxygenation, the fixed value of Donner and Jensen (2006). */
const OXYGENATION: number = 0.75;

/**
 * ESTIMATE: peak epidermal carotenoid absorption in 1/mm of a Gaussian band at
 * 465 nm with a 30 nm width. Amplitude and shape are conventions, not
 * tabulated extinction data. Without it fair skin reflects blue almost as
 * strongly as green.
 */
const CAROTENOID: number = 1.3;

/** Source: Prahl (1999) tabulated wavelengths in nm. */
const PRAHL_WAVELENGTHS: readonly number[] = [
  450, 500, 542, 560, 576, 600, 650, 700,
];

/** Source: oxyhaemoglobin molar extinction at those wavelengths, 1/(cm M) (Prahl 1999). */
const OXY: readonly number[] = [
  62816, 20932.8, 53292, 32613.2, 55540, 3200, 368, 290,
];

/** Source: deoxyhaemoglobin molar extinction at those wavelengths, 1/(cm M) (Prahl 1999). */
const DEOXY: readonly number[] = [
  103292, 20862, 48148, 53788, 40092, 14677.2, 3750.12, 1794.28,
];

/** Source: CIE standard illuminant D65 relative spectral power, 400 to 700 nm by 10 nm. */
const D65: readonly number[] = [
  82.7549, 91.486, 93.4318, 86.6823, 104.865, 117.008, 117.812, 114.861,
  115.923, 108.811, 109.354, 107.802, 104.79, 107.689, 104.405, 104.046, 100,
  96.3342, 95.788, 88.6856, 90.0062, 89.5991, 87.6987, 83.2886, 83.6992,
  80.0268, 80.2146, 82.2778, 78.2842, 69.7213, 71.6091,
];

/** Source: IEC 61966-2-1 XYZ to linear sRGB rows. */
const SRGB: readonly (readonly [number, number, number])[] = [
  [3.2406, -1.5372, -0.4986],
  [-0.9689, 1.8758, 0.0415],
  [0.0557, -0.204, 1.057],
];

const SPECTRUM: ISpectrum = prepareSpectrum();

/** Tabulate every wavelength-dependent term once at module load. */
function prepareSpectrum(): ISpectrum {
  const count: number = D65.length;
  const eumelanin: Float64Array = new Float64Array(count);
  const pheomelanin: Float64Array = new Float64Array(count);
  const baseline: Float64Array = new Float64Array(count);
  const blood: Float64Array = new Float64Array(count);
  const scattering: Float64Array = new Float64Array(count);
  const carotenoid: Float64Array = new Float64Array(count);
  const weights: [Float64Array, Float64Array, Float64Array] = [
    new Float64Array(count),
    new Float64Array(count),
    new Float64Array(count),
  ];
  const totals: [number, number, number] = [0, 0, 0];
  for (let i: number = 0; i < count; ++i) {
    const lambda: number = 400 + 10 * i;
    eumelanin[i] = 6.6e10 * AutoMovieGeometryMath.pow(lambda, -3.33);
    pheomelanin[i] = 2.9e14 * AutoMovieGeometryMath.pow(lambda, -4.75);
    baseline[i] = 0.0244 + 8.53 * Math.exp(-(lambda - 154) / 66.2);
    // Whole blood in 1/mm: ln(10) e 150 g/L / 64,500 g/mol per cm, a
    // tenth of it per mm.
    blood[i] =
      (0.1 * Math.LN10 * 150 *
        (OXYGENATION * extinction(OXY, lambda) +
          (1 - OXYGENATION) * extinction(DEOXY, lambda))) /
      64500;
    scattering[i] =
      0.5 * (14.74 * AutoMovieGeometryMath.pow(lambda, -0.22) +
        2.2e11 * AutoMovieGeometryMath.pow(lambda, -4));
    carotenoid[i] = CAROTENOID * Math.exp(-(((lambda - 465) / 30) ** 2));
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
    blood,
    scattering,
    carotenoid,
    weights,
  };
}

/** Prahl extinction at a wavelength, log-linear between samples and held beyond. */
function extinction(table: readonly number[], lambda: number): number {
  if (lambda <= PRAHL_WAVELENGTHS[0]!) return table[0]!;
  for (let i: number = 1; i < PRAHL_WAVELENGTHS.length; ++i)
    if (lambda <= PRAHL_WAVELENGTHS[i]!) {
      const t: number =
        (lambda - PRAHL_WAVELENGTHS[i - 1]!) /
        (PRAHL_WAVELENGTHS[i]! - PRAHL_WAVELENGTHS[i - 1]!);
      return Math.exp(
        (1 - t) * Math.log(table[i - 1]!) + t * Math.log(table[i]!),
      );
    }
  return table[table.length - 1]!;
}

/** Piecewise Gaussian lobe of Wyman, Sloan and Shirley (2013). */
function lobe(
  lambda: number,
  mean: number,
  below: number,
  above: number,
): number {
  const width: number = lambda < mean ? below : above;
  return Math.exp(-0.5 * ((lambda - mean) / width) ** 2);
}
