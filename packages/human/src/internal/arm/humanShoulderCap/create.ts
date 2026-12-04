import type { IAutoMovieHumanShoulderCap, IAutoMovieHumanShoulderOutline, IAutoMovieHumanTrunkSolve } from "@automovie/interface";
import "../../../generation/AutoMovieHumanArmPrior";
import { AutoMovieHumanTrunkSolve } from "../../../generation/AutoMovieHumanTrunkSolve";

import { ABDUCTION } from "./ABDUCTION";
import { extreme } from "./extreme";

export function create(
  line: IAutoMovieHumanTrunkSolve.IJet,
  shoulderY: number,
  edge: IAutoMovieHumanShoulderCap.IEdge,
): IAutoMovieHumanShoulderOutline {
  // The edge is straight: z falls by the abduction's tangent per mm of height.
  const low: IAutoMovieHumanTrunkSolve.IJet = {
    value: extreme(edge),
    slope: -Math.tan(ABDUCTION),
    curvature: 0,
  };

  return {
    from: edge.y,
    to: shoulderY,
    at: (y: number): IAutoMovieHumanTrunkSolve.IJet =>
      AutoMovieHumanTrunkSolve.quintic(low, line, edge.y, shoulderY, y),
  };
}
