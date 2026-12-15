import type {
  IAutoMovieHumanShoulderCap,
  IAutoMovieHumanShoulderOutline,
  IAutoMovieHumanTrunkSolve,
} from "@automovie/interface";

import "../../../generation/anatomy/AutoMovieHumanArmPrior";
import { humanTrunkSolveQuintic } from "../../trunk/trunk-solve/humanTrunkSolveQuintic";
import { HUMAN_SHOULDER_CAP_ABDUCTION } from "./HUMAN_SHOULDER_CAP_ABDUCTION";
import { humanShoulderCapExtreme } from "./humanShoulderCapExtreme";

/**
 * The cap.
 *
 * @param line The trapezius line's jet at the shoulder point, `at(from)` of the line.
 * @param shoulderY Height of the shoulder point, mm.
 * @param edge The arm's outer edge at the glenohumeral centre's height.
 * @returns The outline from the centre's height to the shoulder point's.
 */
export function humanShoulderCapCreate(
  line: IAutoMovieHumanTrunkSolve.IJet,
  shoulderY: number,
  edge: IAutoMovieHumanShoulderCap.IEdge,
): IAutoMovieHumanShoulderOutline {
  // The edge is straight: z falls by the abduction's tangent per mm of height.
  const low: IAutoMovieHumanTrunkSolve.IJet = {
    value: humanShoulderCapExtreme(edge),
    slope: -Math.tan(HUMAN_SHOULDER_CAP_ABDUCTION),
    curvature: 0,
  };

  return {
    from: edge.y,
    to: shoulderY,
    at: (y: number): IAutoMovieHumanTrunkSolve.IJet =>
      humanTrunkSolveQuintic(low, line, edge.y, shoulderY, y),
  };
}
