import type {
  IAutoMovieHumanShoulderCap,
  IAutoMovieHumanShoulderOutline,
  IAutoMovieHumanTrunkSolve,
} from "@automovie/interface";

import "./AutoMovieHumanArmPrior";
import { AutoMovieHumanTrunkSolve } from "./AutoMovieHumanTrunkSolve";
import { AutoMovieHumanShoulderCapData } from "../internal/arm/AutoMovieHumanShoulderCapData";

/**
 * The shoulder's cap: the corner of the frontal outline between the
 * trapezius line and the deltoid's outer edge, from the shoulder point down
 * to the glenohumeral centre's height.
 *
 * In the frontal plane the trapezius line comes down from the neck and the
 * arm's outer edge runs at the bind's abduction of the humerus, so the
 * outline turns between them, not through a dome. The cap is the quintic
 * Hermite of that turn: it takes the line's jet at the shoulder point, and at
 * the glenohumeral centre's height the arm's outer edge, a straight line whose
 * lateral place there is the arm's centre line plus the ellipse's lateral
 * half size `R STRETCH`. It has no flat apex, so the outline is monotone from
 * the arm to the neck.
 */
export namespace AutoMovieHumanShoulderCap {
  /**
   * The bind's abduction of the arm's axis from the vertical in the frontal
   * plane, radians: the arm prior's humerus direction (`AutoMovieHumanArmPrior.
   * PRIOR.arm.upper`), the same bone the arm's tube is built about, so the
   * shoulders' ellipse and the arm's tube stand on one axis.
   */
  export const ABDUCTION: number = Math.atan2(
    AutoMovieHumanShoulderCapData.HUMERUS[2]!,
    -AutoMovieHumanShoulderCapData.HUMERUS[1]!,
  );

  /** Forward drift of the arm's axis per millimetre of descent: the humerus direction's forward over its downward component. */
  export const FORWARD: number = AutoMovieHumanShoulderCapData.HUMERUS[0]! / -AutoMovieHumanShoulderCapData.HUMERUS[1]!;

  /**
   * Stretch of the arm's horizontal cut over its girth radius: a cylinder whose
   * axis leans from the vertical by the humerus' whole tilt is cut by a level
   * plane into an ellipse longer by one over the cosine of that tilt, along
   * the lean, which lies almost in the frontal plane.
   */
  export const STRETCH: number =
    Math.hypot(AutoMovieHumanShoulderCapData.HUMERUS[0]!, AutoMovieHumanShoulderCapData.HUMERUS[1]!, AutoMovieHumanShoulderCapData.HUMERUS[2]!) / -AutoMovieHumanShoulderCapData.HUMERUS[1]!;

  /**
   * The lateral extreme of the arm's horizontal ellipse at the centre's
   * height: the centre line's place plus the ellipse's lateral half size,
   * `R STRETCH`.
   *
   * @param edge The arm's edge data.
   * @returns The extreme's lateral place, mm.
   */
  export function extreme(edge: IAutoMovieHumanShoulderCap.IEdge): number {
    return edge.z + edge.radius * STRETCH;
  }

  /**
   * The cap.
   *
   * @param line The trapezius line's jet at the shoulder point, `at(from)` of the line.
   * @param shoulderY Height of the shoulder point, mm.
   * @param edge The arm's outer edge at the glenohumeral centre's height.
   * @returns The outline from the centre's height to the shoulder point's.
   */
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
}
