import type { IAutoMovieArcLengthJet, IAutoMovieHumanTrunkQuadrant, IAutoMovieHumanTrunkSection } from "@automovie/interface";

import { quadrant } from "./quadrant";
import { depth } from "./depth";
import { square } from "./square";
import { fold } from "./fold";

export function onMidline(
  s: IAutoMovieHumanTrunkSection,
  side: IAutoMovieHumanTrunkQuadrant.Side,
  next: number,
  folded: boolean = true,
): IAutoMovieArcLengthJet {
  const d: number = depth(s, side);
  const xiNext: number = quadrant(next, square(s, side))[0];
  const sign: number = side === "front" ? 1 : -1;
  const [f0, , f2]: [number, number, number] = folded
    ? fold(s, side, 0)
    : [0, 0, 0];

  // Through the next guide the midline's own parabola is
  // x = middle + sign d (1 - c zeta^2 / 2) with c = 2 (1 - xi) / zeta^2,
  // whose curvature is d c / w^2; the displacement's second derivative adds.
  const c: number = (2 * (1 - xiNext)) / (next * next);
  const kappa: number = (d * c) / (s.width * s.width) + f2;

  return {
    point: [s.middle + sign * (d - f0), 0],
    tangent: side === "front" ? [0, 1] : [0, -1],
    curvature: [-sign * kappa, 0],
  };
}
