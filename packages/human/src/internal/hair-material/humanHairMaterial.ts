import type {
  AutoMovieHumanHairColor,
  IAutoMovieMaterial,
} from "@automovie/interface";

import { HUMAN_HAIR_MIXTURES } from "./HUMAN_HAIR_MIXTURES";
import { humanHairTint } from "./humanHairTint";

/**
 * Opaque reference ribbons and cutout cards share one lighting model.
 *
 * Source: pbrt 4e, Scattering from Hair, typical fibre IOR 1.55.
 * https://pbr-book.org/4ed/Reflection_Models/Scattering_from_Hair
 * ESTIMATE: midpoint roughness and anisotropy are matched comparison
 * controls. This metallic-roughness surface does not model fibre scattering.
 * Turn the anisotropic tangent a quarter turn from U across to V along
 * the guide. A half-covered pixel is the silhouette of a straight edge.
 * A mixture reads both stroke colours from its own atlas in either
 * representation, and opaque ribbons ignore that atlas's coverage.
 *
 * @param color Hair colour.
 * @param masked Cutout card, or an opaque ribbon.
 * @param mixed Whether the surface spans several strands of a mixture. A
 *   single shaft passes false and takes the swatch.
 */
export function humanHairMaterial(
  color: AutoMovieHumanHairColor,
  masked: boolean,
  mixed: boolean = HUMAN_HAIR_MIXTURES[color] !== undefined,
): IAutoMovieMaterial {
  return {
    id: masked ? "hair.card" : "hair.ribbon",
    name: null,
    baseColor: mixed
      ? { r: 1, g: 1, b: 1, a: 1, hex: null }
      : humanHairTint(color),
    metallic: 0,
    roughness: 0.5,
    emissive: null,
    ior: 1.55,
    opacity: 1,
    doubleSided: true,
    anisotropy: { strength: 0.5, rotationDeg: 90, texture: null },
    alphaMode: masked ? "mask" : "opaque",
    ...(masked ? { alphaCutoff: 0.5 } : {}),
    baseColorTexture: masked || mixed
      ? {
          asset: mixed ? "hair." + color : "hair.coverage",
          colorSpace: "srgb",
          texCoord: 0,
          sampler: {
            wrapS: "clamp",
            wrapT: "clamp",
            minFilter: "linear",
            magFilter: "linear",
          },
        }
      : null,
  };
}
