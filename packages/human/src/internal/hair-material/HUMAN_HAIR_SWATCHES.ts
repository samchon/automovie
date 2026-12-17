import type { AutoMovieHumanHairColor } from "@automovie/interface";

/**
 * D65 appearance proxies for the comparison capture, quantized to sRGB8.
 *
 * Source: Vaughn, https://vuir.vu.edu.au/15540/8/VAUGHN%20Michelle-thesis_nosignature.pdf
 * sections 3.2.2 and 3.3.3, table 3.4. LL6 cluster mean (L*, a*, b*)
 * observations, predominantly European adults, including two white-haired
 * participants. These are apparent bundle colours, not pigment concentrations
 * or calibrated fibre albedos. Category assignments are estimates.
 *
 * Derived using the cubic branch of CIELAB inverse at D65, then XYZ to
 * linear sRGB and nearest IEC 61966-2-1 bytes (CSS Color 4 conversion
 * matrices, https://www.w3.org/TR/css-color-4/#color-conversion-code).
 * ESTIMATE: black uses the neutral low endpoint L*=17 reported in
 * https://pubmed.ncbi.nlm.nih.gov/19456938/. Auburn uses equal projected areas
 * of red and brown in linear light. Gray is the linear mean of its white and
 * dark brown strands at the mean of the white share's sourced range in
 * `HUMAN_HAIR_MIXTURES`.
 */
export const HUMAN_HAIR_SWATCHES: Readonly<Record<AutoMovieHumanHairColor, string>> = Object.freeze({
  black: "#2a2a2a",
  darkBrown: "#4b4644", // C5 (30.14, 1.58, 1.73)
  brown: "#574e4b", // C6 (33.92, 2.92, 3.39)
  lightBrown: "#66584f", // C4 (38.48, 3.79, 7.51)
  blond: "#806e5e", // C2 (47.79, 4.41, 11.65)
  auburn: "#65534a",
  red: "#725849", // C1 (39.58, 8.29, 12.79)
  gray: "#7e7971",
  white: "#beb7aa", // C3 (74.62, 0.26, 7.57)
});
