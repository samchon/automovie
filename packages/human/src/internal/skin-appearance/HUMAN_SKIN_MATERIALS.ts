import type { IAutoMovieModel } from "@automovie/interface";

import { HUMAN_USUAL_PIGMENTS } from "./HUMAN_USUAL_PIGMENTS";
import { humanSkinReflectance } from "./humanSkinReflectance";

const [r, g, b]: readonly [number, number, number] = humanSkinReflectance(
  HUMAN_USUAL_PIGMENTS.melanin,
  HUMAN_USUAL_PIGMENTS.eumelaninShare,
  HUMAN_USUAL_PIGMENTS.haemoglobin,
).rgb;

/**
 * Materials of a skin and its eyeballs whose person states no colour.
 *
 * The skin has the colour of `HUMAN_USUAL_PIGMENTS`. A person's own pigments and gloss
 * replace it (`prepareHumanSkinAppearance`).
 *
 * ESTIMATE: both values of roughness and the white of the eye.
 */
export const HUMAN_SKIN_MATERIALS: IAutoMovieModel["materials"] = [
  {
    id: "human.skin",
    name: "human.skin",
    baseColor: { r, g, b, a: 1, hex: null },
    metallic: 0,
    roughness: 0.75,
    emissive: null,
    opacity: 1,
    baseColorTexture: null,
    doubleSided: false,
  },
  {
    id: "human.eye",
    name: "human.eye",
    baseColor: { r: 0.94, g: 0.94, b: 0.95, a: 1, hex: null },
    metallic: 0,
    roughness: 0.15,
    emissive: null,
    opacity: 1,
    baseColorTexture: null,
    doubleSided: false,
  },
];
