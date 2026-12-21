import { AutoMovieGeometryRandom } from "@automovie/geometry";
import type {
  AutoMovieHumanHairColor,
  IAutoMovieMaterial,
} from "@automovie/interface";

import { HUMAN_HAIR_MIXTURES } from "./HUMAN_HAIR_MIXTURES";

/**
 * Alpha-blended surface of one brow's strips.
 *
 * Source: `_make_card_material` and its brow call in CharBaby's
 * blender/build_lashes_brows.py at 047e164d (MIT, Copyright (c) 2026 charbaby
 * contributors): Blender Specular IOR Level scaling reflection at normal
 * incidence. Using `alphaMode: "blend"` preserves the anti-aliased subpixel
 * coverage of individual tapered brow hairs instead of hard binary cutouts.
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
    roughness: 0.54,
    specularIntensity: 2 * 0.35,
    emissive: null,
    opacity: 1,
    doubleSided: true,
    alphaMode: "blend",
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
