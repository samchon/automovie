import type { IAutoMovieMaterial } from "@automovie/interface";

import { bindHumanHairPicture } from "./bindHumanHairPicture";

/**
 * Lay a picture of single hairs over whatever lies behind it.
 *
 * Few hairs share the area of such a picture. From some way off each point of it
 * is mostly empty, so a cut would either drop the hairs or thicken them, while a
 * blend keeps their mass at every distance. It needs cards that are drawn from
 * the back to the front, or hairs of one colour, whose order does not show.
 *
 * @param surface Surface of one hair.
 * @param shade Id of the picture.
 */
export function fadeHumanHairMaterial(
  surface: IAutoMovieMaterial,
  shade: string,
): IAutoMovieMaterial {
  return {
    ...surface,
    doubleSided: true,
    alphaMode: "blend",
    baseColorTexture: bindHumanHairPicture(shade, "srgb"),
  };
}
