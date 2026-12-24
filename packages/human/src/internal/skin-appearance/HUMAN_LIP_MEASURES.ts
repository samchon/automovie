/**
 * Measured colour of the bare lower lip beside that of the skin, in four groups of women.
 *
 * The lip is CIELAB L\*, C\* and hue in degrees under D65, imaged across the surface's
 * reflection, so it holds the light of the inside alone. Source: Charton et al. 2026,
 * "Development of a lip colour chart across four ethnicities", Int J Cosmet Sci,
 * doi:10.1111/ics.70004, 514 women.
 *
 * The skin is L\*, a\*, b\* under D65, the mean of the shaded upper arm and the sunned
 * forearm, with the reflection of the surface. Source: Alaluf et al. 2002, "The impact of
 * epidermal melanin on objective measurements of human skin colour", Pigment Cell Res
 * 15:119-126.
 *
 * ESTIMATE: that the groups of both studies are alike. The first names them African
 * American, Hispanic American, Asian (Chinese) and Caucasian, the second African, Mexican,
 * Chinese and European.
 */
export const HUMAN_LIP_MEASURES: readonly {
  readonly lip: readonly [lightness: number, chroma: number, hue: number];
  readonly skin: readonly [lightness: number, red: number, yellow: number];
}[] = [
  { lip: [33.14, 16.16, 36.75], skin: [43.65, 11.45, 16.7] },
  { lip: [42.48, 25.06, 35.52], skin: [56.15, 10.5, 17.45] },
  { lip: [42.36, 24.99, 35.46], skin: [56.75, 10.55, 17.75] },
  { lip: [45.96, 26.56, 31.93], skin: [59.45, 9.85, 16.25] },
];
