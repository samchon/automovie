/**
 * Convert physical hair melanin concentration, redness and radial roughness
 * into linear sRGB reflectance via Chiang's 5th-degree Principled Hair
 * polynomial fit.
 *
 * Ported from `melanin_to_rgb` in
 * `SamG-Coder/HumanGenProc@63a1591eea999e4c18aa57abc78348ad09da1212`
 * (`crates/body-render/src/pages/fibres.rs:28-44`, MIT License, Copyright (c)
 * 2026 SamG-Coder and contributors), which adopts the Cycles
 * `principled_hair_bsdf` melanin absorption inversion (Chiang et al. 2016,
 * "A Practical and Controllable Hair and Fur Model for Production Path
 * Tracing", EGSR).
 *
 * @param melanin Melanin fraction in `[0, 1]` (0 white, 1 black).
 * @param redness Pheomelanin share in `[0, 1]`; defaults to `0.24`.
 * @param roughness Radial roughness in `[0, 1]`; defaults to `0.48`.
 * @returns Linear sRGB albedo tuple `[r, g, b]` in `[0, 1]`.
 */
export function humanHairMelaninAlbedo(
  melanin: number,
  redness: number = 0.24,
  roughness: number = 0.48,
): [number, number, number] {
  const m: number = Math.min(1, Math.max(0, melanin));
  const red: number = Math.min(1, Math.max(0, redness));
  const r: number = Math.min(1, Math.max(0, roughness));
  const concentration: number = -Math.log(Math.max(1e-4, 1 - m));
  const r2: number = r * r;
  const r3: number = r2 * r;
  const r4: number = r2 * r2;
  const r5: number = r4 * r;
  const scale: number =
    5.969 -
    0.215 * r +
    2.532 * r2 -
    10.73 * r3 +
    5.574 * r4 +
    0.245 * r5;
  const e0: number = EUMELANIN[0] + (PHEOMELANIN[0] - EUMELANIN[0]) * red;
  const e1: number = EUMELANIN[1] + (PHEOMELANIN[1] - EUMELANIN[1]) * red;
  const e2: number = EUMELANIN[2] + (PHEOMELANIN[2] - EUMELANIN[2]) * red;
  return [
    Math.min(1, Math.max(0, Math.exp(-scale * Math.sqrt(e0 * concentration)))),
    Math.min(1, Math.max(0, Math.exp(-scale * Math.sqrt(e1 * concentration)))),
    Math.min(1, Math.max(0, Math.exp(-scale * Math.sqrt(e2 * concentration)))),
  ];
}

/** Eumelanin linear absorption cross-section per sRGB channel (Chiang 2016). */
const EUMELANIN: readonly [number, number, number] = [0.506, 0.841, 1.653];

/** Pheomelanin linear absorption cross-section per sRGB channel (Chiang 2016). */
const PHEOMELANIN: readonly [number, number, number] = [0.343, 0.733, 1.924];
