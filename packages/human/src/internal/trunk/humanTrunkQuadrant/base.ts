import type { IAutoMovieHumanTrunkQuadrant, IAutoMovieHumanTrunkSection } from "@automovie/interface";

import { quadrant } from "./quadrant";
import { depth } from "./depth";
import { square } from "./square";

export function base(
  s: IAutoMovieHumanTrunkSection,
  side: IAutoMovieHumanTrunkQuadrant.Side,
  zeta: number,
): IAutoMovieHumanTrunkQuadrant.BaseResult {
  const xi: number = quadrant(zeta, square(s, side))[0];
  const sign: number = side === "front" ? 1 : -1;

  return [s.middle + sign * depth(s, side) * xi, s.width * zeta];
}
