import type { IAutoMovieMaterial } from "@automovie/interface";

import type { HumanHairColor } from "./HumanHairColor";
import { humanBrowTint } from "./humanBrowTint";
import { lightenHumanHair } from "./lightenHumanHair";

/**
 * Surface of one brow's hairs.
 *
 * It is lit from either side. The hairs carry their shades and their own colours in
 * their picture, which only darkens, so the lightest hair shows here.
 *
 * @reference Humanoit src/portrait/brows.js at ab8ca9cf (MIT), the material of
 *   `createBrows`: roughness 0.78, both sides.
 *
 * @param side The wearer's side.
 * @param color Authored colour.
 */
export function humanBrowMaterial(
  side: "left" | "right",
  color: HumanHairColor,
): IAutoMovieMaterial {
  return {
    id: `brow.${side}`,
    name: null,
    baseColor: lightenHumanHair(color, humanBrowTint),
    metallic: 0,
    roughness: 0.78,
    emissive: null,
    opacity: 1,
    doubleSided: true,
    alphaMode: "opaque",
    baseColorTexture: null,
  };
}
