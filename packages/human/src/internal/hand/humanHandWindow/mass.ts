import type { IAutoMovieHumanHandWindow } from "@automovie/interface";

import { ellipse } from "./ellipse";

export function mass(
  mass: IAutoMovieHumanHandWindow.IMass,
  size: IAutoMovieHumanHandWindow.IMassSize,
  s: number,
  t: number,
): number {
  return (
    mass.height *
    size.depth *
    ellipse(s / (mass.length * size.length), t / (mass.width * size.width))
  );
}
