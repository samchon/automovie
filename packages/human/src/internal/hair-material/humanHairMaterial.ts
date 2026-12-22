import { AutoMovieGeometryRandom } from "@automovie/geometry";
import type {
  AutoMovieHumanHairColor,
  IAutoMovieMaterial,
  IAutoMovieTextureReference,
} from "@automovie/interface";

import { HUMAN_HAIR_MIXTURES } from "./HUMAN_HAIR_MIXTURES";
import { humanHairTint } from "./humanHairTint";

/**
 * Surface of one hair colour, a cutout card or an opaque shaft.
 *
 * Source: the card material of any-hair's addon/any_hair/core/card_setup.py at
 * 9279ff132f (Apache-2.0, Copyright 2026 baitouwuya), which clips the card at
 * alpha 0.42, lights it at roughness 0.38 and applies its normal image at 0.65.
 * Its coat has a roughness of its own, which this material cannot state, so the
 * coat is left out. pbrt 4e, Scattering from Hair, gives the fibre's typical
 * refractive index of 1.55.
 * https://pbr-book.org/4ed/Reflection_Models/Scattering_from_Hair
 *
 * This metallic-roughness surface does not model scattering through a fibre. A
 * mixture's strands carry their colours in the card, so it is not tinted. One
 * shaft cannot hold a mixture and takes the swatch.
 *
 * @param color Hair colour.
 * @param card Cutout card, or the opaque shaft of one modelled hair.
 * @param seed Appearance seed that draws a mixture's white share, part of the
 *   identity of its image.
 */
export function humanHairMaterial(
  color: AutoMovieHumanHairColor,
  card: boolean,
  seed: number = 0,
): IAutoMovieMaterial {
  const mixed: boolean = card && HUMAN_HAIR_MIXTURES[color] !== undefined;
  return {
    id: card ? "hair.card" : "hair.shaft",
    name: null,
    baseColor: mixed
      ? { r: 1, g: 1, b: 1, a: 1, hex: null }
      : humanHairTint(color),
    metallic: 0,
    // A shared satin finish with controlled dielectric specular keeps flat
    // bundles from flashing chalky silver-white under direct lighting.
    roughness: 0.6,
    specularIntensity: 0.42,
    emissive: null,
    ior: 1.55,
    opacity: 1,
    doubleSided: true,
    alphaMode: card ? "mask" : "opaque",
    ...(card
      ? {
          alphaCutoff: 0.42,
          normalTexture: image("hair.normal", "linear"),
          normalScale: 0.45,
        }
      : {}),
    baseColorTexture: card
      ? image(
          mixed
            ? `hair.${color}.${AutoMovieGeometryRandom.deriveSeed(String(seed), color)}`
            : "hair.strands",
          "srgb",
        )
      : null,
  };
}

function image(
  asset: string,
  colorSpace: IAutoMovieTextureReference["colorSpace"],
): IAutoMovieTextureReference {
  return {
    asset,
    colorSpace,
    texCoord: 0,
    sampler: {
      wrapS: "clamp",
      wrapT: "clamp",
      minFilter: "linearMipmapLinear",
      magFilter: "linear",
    },
  };
}
