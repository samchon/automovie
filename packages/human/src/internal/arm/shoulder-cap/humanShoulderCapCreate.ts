import type {
  IAutoMovieHumanShoulderCap,
  IAutoMovieHumanShoulderOutline,
  IAutoMovieHumanTrunkSolve,
} from "@automovie/interface";

import { humanTrunkSolveQuintic } from "../../trunk/trunk-solve/humanTrunkSolveQuintic";
import type { IHumanArmRootCut } from "../arm-root-oval/IHumanArmRootCut";
import { humanArmRootCut } from "../arm-root-oval/humanArmRootCut";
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
  if (
    !(shoulderY > edge.y) ||
    !Number.isFinite(shoulderY - edge.y) ||
    !Number.isFinite(line.value) ||
    !Number.isFinite(line.slope) ||
    !Number.isFinite(line.curvature)
  )
    throw new RangeError("The shoulder needs a finite outline jet above the humeral centre");
  const from: number = edge.y;
  const high: IAutoMovieHumanTrunkSolve.IJet = { ...line };
  const cut: IHumanArmRootCut = humanArmRootCut(edge.humerus);
  const low: IAutoMovieHumanTrunkSolve.IJet = {
    value: humanShoulderCapExtreme(edge, cut),
    slope: cut.lateral === 0 ? 0 : -cut.lateral,
    curvature: 0,
  };

  return {
    from,
    to: shoulderY,
    at: (y: number): IAutoMovieHumanTrunkSolve.IJet => {
      if (!Number.isFinite(y))
        throw new RangeError("Shoulder height must be finite.");
      return humanTrunkSolveQuintic(low, high, from, shoulderY, y);
    },
  };
}
