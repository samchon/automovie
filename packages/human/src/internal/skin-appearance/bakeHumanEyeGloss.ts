import { AutoMovieGeometryUnitStepOperations as U } from "@automovie/geometry";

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
  for (let y: number = 0, p: number = 1; y < size; ++y) {
    const up: number = y + 0.5 - half;
    for (let x: number = 0; x < size; ++x, p += 3) {
      const aside: number = x + 0.5 - half;
      const r: number = scale * Math.sqrt(aside * aside + up * up);
      pixels[p] =
        Math.round(255 * (film + (1 - film) * U.smoothstepBetween(1, 1.12, r)));
    }
  }
  return pixels;
}
