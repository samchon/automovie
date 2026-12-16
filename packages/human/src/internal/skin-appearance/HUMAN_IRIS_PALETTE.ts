import type { AutoMovieHumanIrisColor } from "@automovie/interface";

import type { IHumanIrisPalette } from "./IHumanIrisPalette";

/**
 * Own: artistic linear RGB factors chosen by eye, not measured iris
 * reflectance or pigment. Mean stroma luminance falls in the category
 * order from blue to dark brown. Hazel runs from brown beside the pupil to
 * green toward the rim. Other categories darken slightly outward. Each
 * limbal ring is darker than its outer stroma.
 */
export const HUMAN_IRIS_PALETTE: Readonly<Record<AutoMovieHumanIrisColor, IHumanIrisPalette>> = {
  blue: { inner: [0.2, 0.3, 0.45], outer: [0.16, 0.25, 0.4], limbus: [0.04, 0.06, 0.1] },
  gray: { inner: [0.22, 0.24, 0.25], outer: [0.18, 0.2, 0.21], limbus: [0.06, 0.065, 0.07] },
  green: { inner: [0.15, 0.22, 0.09], outer: [0.12, 0.19, 0.08], limbus: [0.035, 0.05, 0.03] },
  hazel: { inner: [0.22, 0.13, 0.05], outer: [0.13, 0.2, 0.08], limbus: [0.05, 0.05, 0.025] },
  lightBrown: { inner: [0.24, 0.125, 0.05], outer: [0.21, 0.11, 0.045], limbus: [0.07, 0.04, 0.02] },
  brown: { inner: [0.2, 0.1, 0.045], outer: [0.17, 0.085, 0.04], limbus: [0.07, 0.04, 0.025] },
  darkBrown: { inner: [0.07, 0.035, 0.018], outer: [0.06, 0.03, 0.016], limbus: [0.03, 0.018, 0.012] },
};
