import { AutoMovieGeometryRandom } from "@automovie/geometry";
import type {
  AutoMovieHumanHairColor,
  IAutoMovieMaterial,
} from "@automovie/interface";

import { HUMAN_HAIR_MIXTURES } from "./HUMAN_HAIR_MIXTURES";

/**
 * Cutout surface of one brow's strips.
 *
 * Source: `_make_card_material` and its brow call in CharBaby's
 * blender/build_lashes_brows.py at 047e164d (MIT, Copyright (c) 2026 charbaby
 * contributors): roughness 0.46 and Blender's Specular IOR Level 0.38, which
 * scales the reflection at normal incidence so that 0.5 leaves it alone. Its
 * anisotropy names no tangent direction and is left out.
 *
 * The source dithers the image's alpha. This contract has no dithering, so the
 * strip is cut at glTF's default of one half. The image holds the colour, and
 * its name everything that changes it.
 *
 * @param side The wearer's side.
 * @param color Authored colour.
 * @param density Authored density.
 * @param seed Appearance seed that draws gray hair's white share.
 */
export function humanBrowMaterial(
  side: "left" | "right",
  color: AutoMovieHumanHairColor,
  density: number,
  seed: number = 0,
): IAutoMovieMaterial {
  return {
    id: `brow.${side}`,
    name: null,
    baseColor: { r: 1, g: 1, b: 1, a: 1, hex: null },
    metallic: 0,
    roughness: 0.46,
    specularIntensity: 2 * 0.38,
    emissive: null,
    opacity: 1,
    doubleSided: true,
    alphaMode: "mask",
    alphaCutoff: 0.5,
    baseColorTexture: {
      asset: [
        "brow", side, color, density,
        ...(HUMAN_HAIR_MIXTURES[color] === undefined
          ? []
          : [AutoMovieGeometryRandom.deriveSeed(String(seed), color)]),
      ].join("."),
      colorSpace: "srgb",
      texCoord: 0,
      sampler: {
        wrapS: "clamp",
        wrapT: "clamp",
        minFilter: "linearMipmapLinear",
        magFilter: "linear",
      },
    },
  };
}
