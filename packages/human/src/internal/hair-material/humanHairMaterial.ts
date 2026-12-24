import type {
  AutoMovieHumanHairColor,
  IAutoMovieColor,
  IAutoMovieMaterial,
} from "@automovie/interface";

import { HUMAN_HAIR_BRIGHTEST } from "./HUMAN_HAIR_BRIGHTEST";
import { HUMAN_HAIR_MIXTURES } from "./HUMAN_HAIR_MIXTURES";
import { humanHairTint } from "./humanHairTint";

/**
 * Surface of one hair colour, for a head of strands or a single shaft.
 *
 * The strands hold their shades in their vertex colours, which only darken, so
 * the colour here is that of the lightest one. In a mixture it is the white
 * strand's.
 *
 * The round side of a modelled shaft would mirror the lamps behind the head in
 * full, so a shaft reflects a share of the lobe.
 *
 * A head of strands answers the lamps as a mass of fibres does. A modelled shaft has a
 * round side of its own, so it has no fibres on it. One shaft cannot hold a mixture and
 * takes the swatch.
 *
 * @reference Humanoit at 7c9c898 (MIT), src/portrait/hair.js, the combed
 *   material of `hair`: roughness 0.669 for a shaft, a lobe stretched by 0.39 across the
 *   strands, and a sheen at roughness 0.54 of 0.12 of the hair's own colour, without
 *   its index of 1.39; https://github.com/azakhary/humanoit
 * @reference Humanoit at ab8ca9cf (MIT), src/hair-studio/strand-detail.js,
 *   `shadeFiber`: a hair reflects `0.28 + 0.72 f` of its gloss of 0.45. The
 *   share `f` of light from the front is one on a head of strands, whose far sides
 *   are hidden, and averages one half around a shaft, which gives 0.288; https://github.com/azakhary/humanoit
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the roughness, the stretch and
 *   the width and shift of the highlight of a head of strands, at the gloss that its cuts
 *   start with
 * @reference [Marschner et al. 2003](https://doi.org/10.1145/882262.882345): the index 1.55 of keratin
 *
 * @param color Hair colour.
 * @param strands Whether it is a head of strands, or the shaft of one modelled
 *   hair such as a lash.
 */
export function humanHairMaterial(
  color: AutoMovieHumanHairColor,
  strands: boolean,
): IAutoMovieMaterial {
  const tint: IAutoMovieColor = humanHairTint(
    strands ? (HUMAN_HAIR_MIXTURES[color]?.white ?? color) : color,
  );
  const gain: number = strands ? HUMAN_HAIR_BRIGHTEST : 1;
  return {
    id: strands ? "hair.strands" : "hair.shaft",
    name: null,
    baseColor: {
      r: Math.min(1, gain * tint.r),
      g: Math.min(1, gain * tint.g),
      b: Math.min(1, gain * tint.b),
      a: 1,
      hex: null,
    },
    metallic: 0,
    roughness: strands ? 0.68 - 0.315 * GLOSS : 0.669,
    ior: 1.55,
    // V runs along a strand from its root.
    ...(strands
      ? {
          anisotropy: { strength: 0.34 + 0.46 * GLOSS, rotationDeg: 90, texture: null },
          fibre: { spreadAlongDeg: DEGREE * DEVIATION * (0.245 - 0.095 * GLOSS), tiltDeg: DEGREE * 0.042 },
        }
      : {
          specularIntensity: 0.288,
          sheen: {
            color: { r: 0.12 * tint.r, g: 0.12 * tint.g, b: 0.12 * tint.b, a: 1, hex: null },
            roughness: 0.54,
          },
        }),
    emissive: null,
    opacity: 1,
    // Strands bring a back of their own, so that no renderer turns their normals.
    doubleSided: !strands,
    alphaMode: "opaque",
    baseColorTexture: null,
  };
}

/** Gloss that the source's cuts start with, from zero to one. */
const GLOSS: number = 0.35;

/** Standard deviation of the source's lobe `2^-(x / width)^2` over its width. */
const DEVIATION: number = Math.sqrt(1 / (2 * Math.LN2));

/** Degrees of a radian. */
const DEGREE: number = 180 / Math.PI;
