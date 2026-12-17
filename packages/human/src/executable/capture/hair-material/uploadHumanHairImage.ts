import type { IAutoMovieEncodePng } from "@automovie/interface";
import * as THREE from "three";

/** Widen one baked image to the RGBA texture a decoded model image becomes. */
export function uploadHumanHairImage(
  image: IAutoMovieEncodePng.IProps,
): THREE.DataTexture {
  const { width, height, pixels }: IAutoMovieEncodePng.IProps = image;
  const channels: number = pixels.length / (width * height);
  const rgba: Uint8Array = new Uint8Array(4 * width * height).fill(255);
  for (let i: number = 0; i < width * height; ++i)
    for (let c: number = 0; c < channels; ++c)
      rgba[4 * i + c] = pixels[channels * i + c]!;
  const texture: THREE.DataTexture = new THREE.DataTexture(rgba, width, height);
  texture.generateMipmaps = true;
  return texture;
}
