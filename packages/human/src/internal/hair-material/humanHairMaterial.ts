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
 * Ported from the combed hair material of `hair` in Humanoit's
 * src/portrait/hair.js at 7c9c898 (MIT): roughness 0.669, a
 * lobe stretched by 0.39 across the strands, and a sheen at roughness 0.54 of
 * 0.12 of the hair's own colour. The strands hold their shades in their vertex
 * colours, which only darken, so the colour here is that of the lightest one.
 * In a mixture it is the white strand's. The index is the 1.55 of keratin (Marschner
 * et al. 2003, "Light Scattering from Human Hair Fibers", SIGGRAPH) and not the
 * source's 1.39.
 *
 * A shaft reflects 0.288 of the source's lobe, after `shadeFiber` in its
 * src/hair-studio/strand-detail.js at ab8ca9cf: a gloss of 0.45 times
 * `0.28 + 0.72 f`, whose share `f` of light from the front averages one half
 * around a fibre. The round side of a modelled shaft would mirror the lamps
 * behind the head in full.
 *
 * This metallic-roughness surface does not model scattering through a fibre.
 * One shaft cannot hold a mixture and takes the swatch.
 *
 * @param color Hair colour.
 * @param strands Whether it is a head of strands, or the shaft of one modelled
 *   hair such as a lash.
 */
export function humanHairMaterial(
  color: AutoMovieHumanHairColor,
  strands: boolean,
): IAutoMovieMaterial {
  const tint: IAutoMovieColor = humanHairTint(strands ? HUMAN_HAIR_MIXTURES[color]?.white ?? color : color);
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
    roughness: 0.669,
    ior: 1.55,
    // U runs across a strand, the way its round side spreads the light.
    ...(strands
      ? { anisotropy: { strength: 0.39, rotationDeg: 0, texture: null } }
      : { specularIntensity: 0.288 }),
    sheen: {
      color: { r: 0.12 * tint.r, g: 0.12 * tint.g, b: 0.12 * tint.b, a: 1, hex: null },
      roughness: 0.54,
    },
    emissive: null,
    opacity: 1,
    // Strands bring a back of their own, so that no renderer turns their normals.
    doubleSided: !strands,
    alphaMode: "opaque",
    baseColorTexture: null,
  };
}
