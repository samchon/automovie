import { AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";

import { HUMAN_GLOBE_FRONT } from "./HUMAN_GLOBE_FRONT";
import { HUMAN_GLOSS_ROUGHNESS } from "./HUMAN_GLOSS_ROUGHNESS";
import type { IHumanEyeGlobe } from "./IHumanEyeGlobe";

/**
 * Bake the gloss of an eye into the image `unwrapHumanGlobe` lays a globe on.
 *
 * Green multiplies the sclera's roughness. The film over the cornea keeps its own
 * roughness as far as the limbus. ESTIMATE: it then rises to the sclera's over
 * 0.12 iris radii, the width of the limbal shade in `sampleHumanSclera`. The
 * other channels are one. Bytes are linear.
 *
 * @param size Image edge, pixels.
 * @param globe Eyeball of the person.
 * @returns RGB bytes in row order.
 */
export function bakeHumanEyeGloss(
  size: number,
  { limbusRadius, radial }: Pick<IHumanEyeGlobe.IDimensions, "limbusRadius" | "radial">,
): Uint8Array {
  const scale: number = (radial / limbusRadius) / (HUMAN_GLOBE_FRONT * size);
  const film: number = HUMAN_GLOSS_ROUGHNESS.cornea /
    HUMAN_GLOSS_ROUGHNESS.sclera;
  const half: number = size / 2;
  const pixels: Uint8Array = new Uint8Array(3 * size * size).fill(255);
  // The film is radial. Reflections of a pixel centre have exactly the
  // same squared distance, including the middle row of an odd image.
  const stride: number = 3 * size;
  for (let y: number = 0; y < half; ++y) {
    const row: number = y * stride;
    const up: number = y + 0.5 - half;
    for (let x: number = 0; x < half; ++x) {
      const aside: number = x + 0.5 - half;
      const r: number = scale * Math.sqrt(aside * aside + up * up);
      const green: number =
        Math.round(255 * (film + (1 - film) * AutoMovieGeometryUnitStepOperations.smoothstepBetween(1, 1.12, r)));
      pixels[row + 3 * x + 1] = green;
      pixels[row + 3 * (size - 1 - x) + 1] = green;
    }
    pixels.copyWithin((size - 1 - y) * stride, row, row + stride);
  }
  return pixels;
}
