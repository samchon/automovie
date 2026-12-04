import type { IAutoMovieArcLengthJet, IAutoMovieHumanTrunkQuadrant, IAutoMovieHumanTrunkSection } from "@automovie/interface";

import { quadrant } from "./quadrant";
import { depth } from "./depth";
import { square } from "./square";

export function onWidest(
  s: IAutoMovieHumanTrunkSection,
  before: number,
  after: number,
): IAutoMovieArcLengthJet {
  function parabola(
    side: IAutoMovieHumanTrunkQuadrant.Side,
    share: number,
  ): number {
    const d: number = depth(s, side);
    const xi: number = quadrant(share, square(s, side))[0];

    // Near the widest point zeta = 1 - c xi^2 / 2, so z = w - w c xi^2 / 2
    // and the curvature is w c / d^2.
    const c: number = (2 * (1 - share)) / (xi * xi);

    return (s.width * c) / (d * d);
  }
  const kappa: number =
    (parabola("front", before) + parabola("back", after)) / 2;

  return {
    point: [s.middle, s.width],
    tangent: [-1, 0],
    curvature: [0, -kappa],
  };
}
