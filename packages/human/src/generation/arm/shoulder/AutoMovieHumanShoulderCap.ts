import type {
  IAutoMovieHumanShoulderCap,
  IAutoMovieHumanShoulderOutline,
  IAutoMovieHumanTrunkSolve,
} from "@automovie/interface";

import { humanShoulderCapCreate } from "../../../internal/arm/shoulder-cap/humanShoulderCapCreate";
import { humanShoulderCapExtreme } from "../../../internal/arm/shoulder-cap/humanShoulderCapExtreme";

/**
 * Match the lateral support of a tilted circular humeral cylinder to
 * the trapezius outline with a quintic sharing both endpoint jets.
 */
export namespace AutoMovieHumanShoulderCap {
  /**
   * Lateral support at shoulder joint height in millimetres.
   *
   * @throws {RangeError} For a non-descending axis or invalid radius or support.
   */
  export function extreme(edge: IAutoMovieHumanShoulderCap.IEdge): number {
    return humanShoulderCapExtreme(edge);
  }

  /**
   * The cap.
   *
   * @param line The trapezius line's jet at the shoulder point, `at(from)` of the line.
   * @param shoulderY Height of the shoulder point, mm.
   * @param edge The arm's outer edge at the glenohumeral centre's height.
   * @returns The outline from the centre's height to the shoulder point's.
   * @throws {RangeError} For a non-descending arm, invalid support or a nonfinite jet or nonpositive interval.
   */
  export function create(
    line: IAutoMovieHumanTrunkSolve.IJet,
    shoulderY: number,
    edge: IAutoMovieHumanShoulderCap.IEdge,
  ): IAutoMovieHumanShoulderOutline {
    return humanShoulderCapCreate(line, shoulderY, edge);
  }
}
