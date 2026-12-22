import type { IAutoMovieHumanPigmentation } from "@automovie/interface";

import { humanEyeGlobeDimensions } from "../head/eye-globe/humanEyeGlobeDimensions";
import { HUMAN_IRIS_PALETTE } from "./HUMAN_IRIS_PALETTE";
import type { IHumanIrisPalette } from "./IHumanIrisPalette";
import { encodeHumanSrgb } from "./encodeHumanSrgb";
import { sampleHumanIris } from "./sampleHumanIris";

/**
 * Bake one iris category into the image `unwrapHumanGlobe` lays a globe on.
 *
 * The iris generator is sampled once per pixel, so its fibres show at the image's
 * own resolution instead of the globe's vertex spacing. Every pixel outside the
 * limbus takes the sclera's colour. Bytes are sRGB.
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
  const palette: IHumanIrisPalette = HUMAN_IRIS_PALETTE[iris];
  const sclera0: number = sclera[0];
  const sclera1: number = sclera[1];
  const sclera2: number = sclera[2];
  const scleraR: number = encodeHumanSrgb(sclera0);
  const scleraG: number = encodeHumanSrgb(sclera1);
  const scleraB: number = encodeHumanSrgb(sclera2);
  const limit: number = 1 + Math.max(1e-5, scale);
  const limitSq: number = limit * limit;
  const half: number = size / 2;
  for (let y: number = 0, p: number = 0; y < size; ++y) {
    const iy: number = (y + 0.5 - half) * scale;
    const iySq: number = iy * iy;
    for (let x: number = 0; x < size; ++x, p += 3) {
      const ix: number = (x + 0.5 - half) * scale;
      if (ix * ix + iySq >= limitSq) {
        pixels[p] = scleraR;
        pixels[p + 1] = scleraG;
        pixels[p + 2] = scleraB;
        continue;
      }
      sampleHumanIris(ix, iy, scale, pupil, palette, sample);
      const cover: number = sample[3];
      pixels[p] = encodeHumanSrgb(sclera0 + (Math.min(1, sample[0]) - sclera0) * cover);
      pixels[p + 1] = encodeHumanSrgb(sclera1 + (Math.min(1, sample[1]) - sclera1) * cover);
      pixels[p + 2] = encodeHumanSrgb(sclera2 + (Math.min(1, sample[2]) - sclera2) * cover);
    }
  }
  return pixels;
}

/** Image radius of a globe's equator, the same as in `unwrapHumanGlobe`. */
const FRONT: number = 0.45;
