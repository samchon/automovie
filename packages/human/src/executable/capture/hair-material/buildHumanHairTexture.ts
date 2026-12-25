import * as THREE from "three";

import type { IHumanHairPicture } from "../../../internal/scalp-hair/IHumanHairPicture";

/** Build the texture of a picture of hairs, which stay sharp on cards seen at a slant. */
export function buildHumanHairTexture({ width, height, shade }: IHumanHairPicture): THREE.DataTexture {
  const texture: THREE.DataTexture = new THREE.DataTexture(shade, width, height);
  texture.generateMipmaps = true;
  texture.anisotropy = 8;
  return texture;
}
