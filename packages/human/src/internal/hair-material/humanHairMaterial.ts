import type { AutoMovieHumanHairColor, IAutoMovieMaterial } from "@automovie/interface";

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
 */
export function humanHairMaterial(
  color: AutoMovieHumanHairColor,
  masked: boolean,
): IAutoMovieMaterial {
  return {
    id: masked ? "hair.card" : "hair.ribbon",
    name: null,
    baseColor: humanHairTint(color),
    metallic: 0,
    roughness: 0.5,
    emissive: null,
    ior: 1.55,
    opacity: 1,
    doubleSided: true,
    anisotropy: { strength: 0.5, rotationDeg: 90, texture: null },
    alphaMode: masked ? "mask" : "opaque",
    ...(masked ? { alphaCutoff: 0.5 } : {}),
    baseColorTexture: masked ? {
      asset: "hair.coverage",
      colorSpace: "srgb",
      texCoord: 0,
      sampler: {
        wrapS: "clamp",
        wrapT: "clamp",
        minFilter: "linear",
        magFilter: "linear",
      },
    } : null,
  };
}
