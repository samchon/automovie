import type { IAutoMovieMaterial } from "@automovie/interface";
import { AutoMovieRenderMaterial } from "@automovie/render";
import * as THREE from "three";

import { fadeHumanHairMaterial } from "../../../internal/hair-material/fadeHumanHairMaterial";
import type { IHumanHairPicture } from "../../../internal/scalp-hair/IHumanHairPicture";
import { buildHumanHairTexture } from "./buildHumanHairTexture";

/**
 * Build the surface of cards that show one picture of hairs.
 *
 * Disposing the material releases the picture with it.
 *
 * @param surface Surface of one hair.
 * @param picture Hairs of the cards.
 */
export function buildHumanHairPictureMaterial(
  surface: IAutoMovieMaterial,
  picture: IHumanHairPicture,
): THREE.MeshPhysicalMaterial {
  const texture: THREE.DataTexture = buildHumanHairTexture(picture);
  const material: THREE.MeshPhysicalMaterial = AutoMovieRenderMaterial.build(
    fadeHumanHairMaterial(surface, "shade"),
    (): THREE.Texture => texture,
  );
  material.addEventListener("dispose", (): void => texture.dispose());
  return material;
}
