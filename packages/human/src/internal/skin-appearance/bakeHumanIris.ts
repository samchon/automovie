import type { IAutoMovieHumanPigmentation } from "@automovie/interface";

import { humanEyeGlobeDimensions } from "../head/eye-globe/humanEyeGlobeDimensions";
import { HUMAN_IRIS_PALETTE } from "./HUMAN_IRIS_PALETTE";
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
  for (let y: number = 0; y < size; ++y)
    for (let x: number = 0; x < size; ++x) {
      sampleHumanIris(
        (x + 0.5 - size / 2) * scale,
        (y + 0.5 - size / 2) * scale,
        scale,
        pupil,
        HUMAN_IRIS_PALETTE[iris],
        sample,
      );
      for (let c: number = 0; c < 3; ++c)
        pixels[3 * (y * size + x) + c] = encodeHumanSrgb(
          sclera[c]! + (Math.min(1, sample[c]!) - sclera[c]!) * sample[3],
        );
    }
  return pixels;
}

/** Image radius of a globe's equator, the same as in `unwrapHumanGlobe`. */
const FRONT: number = 0.45;
