import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelSite } from "@automovie/interface";

import { BALL_BUILD_TWO_HANDS } from "./BALL_BUILD_TWO_HANDS";

/**
 * The grip at a ball's centre, in two hands when it is wide, and its top.
 *
 * @param diameter The short diameter in metres, which selects the grip.
 * @param high The height from the floor in metres, which the grip closes on.
 */
export function declareBallSites(
  diameter: number,
  high: number,
): IAutoMovieModelSite<"grip" | "top">[] {
  const facing = { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } };
  return [
    {
      id: "grip",
      kind: "handle",
      symmetry: "round",
      at: { part: "ball", axes: "model", facing },
      grip: AutoMovieCoreModelCompiler.fits(diameter, {
        minimum: BALL_BUILD_TWO_HANDS,
        open: "minimum",
      })
        ? "two-hand"
        : "power",
      aperture: high,
    },
    {
      id: "top",
      kind: "surface",
      at: { part: "ball", axes: "model", align: { y: "max" }, facing },
    },
  ];
}
