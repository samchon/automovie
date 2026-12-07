import type { IAutoMovieHumanHandWindow } from "@automovie/interface";

import { humanHandWindowEllipse } from "./humanHandWindowEllipse";

/**
 * A mass's height over the skin under it, mm.
 *
 * @param size Its fixed sizes.
 * @param s Along its frame from its middle, mm.
 * @param t Across it, mm.
 * @returns The height, mm.
 */
export function humanHandWindowMass(
  mass: IAutoMovieHumanHandWindow.IMass,
  size: IAutoMovieHumanHandWindow.IMassSize,
  s: number,
  t: number,
): number {
  return (
    mass.height *
    size.depth *
    humanHandWindowEllipse(s / (mass.length * size.length), t / (mass.width * size.width))
  );
}
