import type { IAutoMovieHumanPigmentation } from "@automovie/interface";

import { humanEyeGlobeDimensions } from "../head/eye-globe/humanEyeGlobeDimensions";
import { HUMAN_IRIS_PALETTE } from "./HUMAN_IRIS_PALETTE";
import type { IHumanIrisPalette } from "./IHumanIrisPalette";
import { encodeHumanSrgb } from "./encodeHumanSrgb";
import { sampleHumanIris } from "./sampleHumanIris";
import { sampleHumanSclera } from "./sampleHumanSclera";

/**
 * Bake one iris category into the image `unwrapHumanGlobe` lays a globe on.
 *
 * The iris and sclera generators are sampled once per pixel, so fibres and
 * vessels show at the image's own resolution instead of the globe's vertex
 * spacing. Bytes are sRGB.
 *
 * @param iris Authored iris category.
 * @param sclera Linear albedo of the prepared eye material.
 * @param size Image edge, pixels.
 * @returns RGB bytes in row order.
 */
export function bakeHumanIris(
  iris: IAutoMovieHumanPigmentation["iris"],
  sclera: readonly [number, number, number],
  size: number,
): Uint8Array {
  const { limbusRadius, pupilRadius, radial }: typeof humanEyeGlobeDimensions = humanEyeGlobeDimensions;
  // The front hemisphere's radius `rho` lies `FRONT rho / radial` from the centre.
  const scale: number = (radial / limbusRadius) / (FRONT * size);
  const pupil: number = pupilRadius / limbusRadius;
  const pixels: Uint8Array = new Uint8Array(3 * size * size);
  const sample: [number, number, number, number] = [0, 0, 0, 0];
  const white: [number, number, number] = [0, 0, 0];
  const palette: IHumanIrisPalette = HUMAN_IRIS_PALETTE[iris];
  const half: number = size / 2;
  for (let y: number = 0, p: number = 0; y < size; ++y) {
    const iy: number = (y + 0.5 - half) * scale;
    for (let x: number = 0; x < size; ++x, p += 3) {
      const ix: number = (x + 0.5 - half) * scale;
      sampleHumanIris(ix, iy, scale, pupil, palette, sample);
      const cover: number = sample[3];
      if (cover < 1)
        sampleHumanSclera(ix, iy, scale, radial / limbusRadius, sclera, white);
      for (let c: number = 0; c < 3; ++c)
        pixels[p + c] = encodeHumanSrgb(cover === 0
          ? white[c]!
          : white[c]! + (Math.min(1, sample[c]!) - white[c]!) * cover);
    }
  }
  return pixels;
}

/** Image radius of a globe's equator, the same as in `unwrapHumanGlobe`. */
const FRONT: number = 0.45;
