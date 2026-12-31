import { AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";

import type { IHumanHairAtlas } from "./IHumanHairAtlas";

/**
 * Draw the one hair that every stroke of `strokeHumanHair` shows.
 *
 * Across it the edges fade and the highlight widens. Along it the first quarter fades in
 * from nothing, the last quarter fades out, and the middle is even.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the edge of a detail strand
 *   of its portrait, and the opacity that a vertex takes from how far it has faded in
 */
export function drawHumanHairStroke(): Pick<IHumanHairAtlas, "size" | "shade" | "flow"> {
  const shade: Uint8Array = new Uint8Array(4 * SIZE * SIZE).fill(255);
  const flow: Uint8Array = new Uint8Array(4 * SIZE * SIZE).fill(255);
  for (let row: number = 0; row < SIZE; ++row) {
    const v: number = (row + 0.5) / SIZE;
    const fade: number = Math.min(1, 4 * v, 4 * (1 - v));
    for (let column: number = 0; column < SIZE; ++column) {
      const at: number = 4 * (SIZE * row + column);
      const edge: number = AutoMovieGeometryUnitStepOperations.smoothstepBetween(
        0.42,
        1,
        Math.abs(2 * (column + 0.5) / SIZE - 1),
      );
      shade[at + 3] = Math.round(255 * 0.74 * Math.sqrt(fade) * (1 - edge));
      flow[at + 1] = 128;
      flow[at + 2] = Math.round(255 * (1 - 0.54 * edge));
    }
  }
  return { size: SIZE, shade, flow };
}

/** Edge of both pictures, texels. */
const SIZE: number = 128;
