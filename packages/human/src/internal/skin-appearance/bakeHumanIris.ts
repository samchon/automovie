import type { IAutoMovieHumanEyeGlobe, IAutoMovieHumanPigmentation } from "@automovie/interface";

import { smoothHumanRelief } from "../skin-relief/smoothHumanRelief";
import { HUMAN_GLOBE_FRONT } from "./HUMAN_GLOBE_FRONT";
import { HUMAN_IRIS_PALETTE } from "./HUMAN_IRIS_PALETTE";
import type { IHumanIrisPalette } from "./IHumanIrisPalette";
import { encodeHumanSrgb } from "./encodeHumanSrgb";
import { growHumanVessels } from "./growHumanVessels";
import { sampleHumanIris } from "./sampleHumanIris";
import { sampleHumanSclera } from "./sampleHumanSclera";

/**
 * Bake one iris category into the image `unwrapHumanGlobe` lays a globe on.
 *
 * The iris and sclera generators are sampled once per pixel, so fibres and
 * vessels show at the image's own resolution instead of the globe's vertex
 * spacing. Bytes are sRGB. The vessels show less beside the iris than toward the corners.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): what a vessel takes from the white, and where it begins to show
 *
 * @param iris Authored iris category.
 * @param sclera Linear albedo of the prepared eye material.
 * @param size Image edge, pixels.
 * @param globe Eyeball of the person.
 * @returns RGB bytes in row order.
 */
export function bakeHumanIris(
  iris: IAutoMovieHumanPigmentation["iris"],
  sclera: readonly [number, number, number],
  size: number,
  { limbusRadius, pupilRadius, radial }: Pick<IAutoMovieHumanEyeGlobe.IDimensions, "limbusRadius" | "pupilRadius" | "radial">,
): Uint8Array {
  // The front hemisphere's radius `rho` lies `HUMAN_GLOBE_FRONT rho / radial` from the centre.
  const scale: number = (radial / limbusRadius) / (HUMAN_GLOBE_FRONT * size);
  const pupil: number = pupilRadius / limbusRadius;
  const pixels: Uint8Array = new Uint8Array(3 * size * size);
  const sample: [number, number, number, number] = [0, 0, 0, 0];
  const white: [number, number, number] = [0, 0, 0];
  const palette: IHumanIrisPalette = HUMAN_IRIS_PALETTE[iris];
  const half: number = size / 2;
  const vessels: Uint8Array = growHumanVessels(size, scale);
  for (let y: number = 0, p: number = 0; y < size; ++y) {
    const iy: number = (y + 0.5 - half) * scale;
    for (let x: number = 0; x < size; ++x, p += 3) {
      const ix: number = (x + 0.5 - half) * scale;
      sampleHumanIris(ix, iy, scale, pupil, palette, sample);
      const cover: number = sample[3];
      if (cover < 1)
        sampleHumanSclera(ix, iy, radial / limbusRadius, sclera, white);
      const away: number = Math.hypot(ix, iy);
      const shown: number = VEINS * (1 - cover) * smoothHumanRelief(1, 1.435, away) *
        (1 - smoothHumanRelief(radial / limbusRadius, (1.15 * radial) / limbusRadius, away));
      const at: number = (2 * p) / 3;
      for (let c: number = 0; c < 3; ++c)
        pixels[p + c] = Math.max(0, Math.round(encodeHumanSrgb(cover === 0
          ? white[c]!
          : white[c]! + (Math.min(1, sample[c]!) - white[c]!) * cover) -
          shown * (FINE[c]! * vessels[at]! + DEEP[c]! * vessels[at + 1]!)));
    }
  }
  return pixels;
}

/** Share of the vessels that shows in a healthy eye. */
const VEINS: number = 0.4;

/** Share of the strength of a surface vessel that each byte of the white loses. */
const FINE: readonly [number, number, number] = [0.12, 0.9, 0.66];

/** The same of a vessel beneath. */
const DEEP: readonly [number, number, number] = [0.43, 0.94, 0.52];
