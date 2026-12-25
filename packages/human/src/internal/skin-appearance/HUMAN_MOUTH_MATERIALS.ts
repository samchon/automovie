import type { IAutoMovieModel } from "@automovie/interface";

const GINGIVA: IAutoMovieModel["materials"][number] = {
  id: "human.gingiva",
  name: "human.gingiva",
  baseColor: { r: 0.385, g: 0.138, b: 0.116, a: 1, hex: null },
  metallic: 0,
  roughness: 0.4,
  emissive: null,
  opacity: 1,
  baseColorTexture: null,
  doubleSided: false,
};

/**
 * Materials of the teeth, the gums, the tongue and the lining of the mouth.
 *
 * Each colour is a mean CIELAB of living people, converted at D65 to linear
 * sRGB. The tooth and gum papers do not state an illuminant, so D65 is assumed
 * for them.
 *
 * - Enamel: L* 85.3, a* -1.5, b* 16.3, upper incisors of 123 adults aged 21 to
 *   29 (PMC4689248).
 * - Gingiva: L* 50.6, a* 24.2, b* 15.2, middle zone of the attached gingiva of
 *   360 Caucasian adults without gum pigmentation, men and women weighted by
 *   their number (PMC11415462).
 * - Tongue: L* 53.31, a* 20.63, b* 7.6, the 478 tongues that clinicians called
 *   light red among 729 (PMC5168476).
 *
 * ESTIMATE: the lining takes the colour of the gums, since no measurement of the lining
 * itself was found.
 *
 * ESTIMATE: every roughness. No measurement of a wet mouth was found.
 */
export const HUMAN_MOUTH_MATERIALS: IAutoMovieModel["materials"] = [
  {
    id: "human.enamel",
    name: "human.enamel",
    baseColor: { r: 0.737, g: 0.665, b: 0.47, a: 1, hex: null },
    metallic: 0,
    roughness: 0.25,
    emissive: null,
    opacity: 1,
    baseColorTexture: null,
    doubleSided: false,
  },
  GINGIVA,
  {
    id: "human.tongue",
    name: "human.tongue",
    baseColor: { r: 0.38, g: 0.168, b: 0.172, a: 1, hex: null },
    metallic: 0,
    roughness: 0.35,
    emissive: null,
    opacity: 1,
    baseColorTexture: null,
    doubleSided: false,
  },
  { ...GINGIVA, id: "human.mucosa", name: "human.mucosa" },
];
