import type {
  AutoMovieHumanHairColor,
  IAutoMovieMaterial,
} from "@automovie/interface";

import { HUMAN_HAIR_MIXTURES } from "./HUMAN_HAIR_MIXTURES";
import { humanBrowTint } from "./humanBrowTint";

/**
 * Surface of one brow's hairs.
 *
 * It is lit from either side. The hairs carry their shades, and in a mixture their
 * dyes, in their vertex colours, which only darken, so a mixture shows its white
 * here.
 *
 * @reference Humanoit src/portrait/brows.js at ab8ca9cf (MIT), the material of
 *   `createBrows`: roughness 0.78, both sides.
 *
 * @param side The wearer's side.
 * @param color Authored colour.
 */
export function humanBrowMaterial(
  side: "left" | "right",
  color: AutoMovieHumanHairColor,
): IAutoMovieMaterial {
  return {
    id: `brow.${side}`,
    name: null,
    baseColor: humanBrowTint(HUMAN_HAIR_MIXTURES[color]?.white ?? color),
    metallic: 0,
    roughness: 0.78,
    emissive: null,
    opacity: 1,
    doubleSided: true,
    alphaMode: "opaque",
    baseColorTexture: null,
  };
}
