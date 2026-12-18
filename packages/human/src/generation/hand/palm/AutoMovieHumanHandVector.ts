import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHandVector,
} from "@automovie/interface";

import { HUMAN_HAND_VECTOR_TWO_PI } from "../../../internal/hand/hand-vector/HUMAN_HAND_VECTOR_TWO_PI";
import { humanHandVectorAcross } from "../../../internal/hand/hand-vector/humanHandVectorAcross";
import { humanHandVectorHull } from "../../../internal/hand/hand-vector/humanHandVectorHull";
import { humanHandVectorMean } from "../../../internal/hand/hand-vector/humanHandVectorMean";

/**
 * The small vector mathematics the hand's pieces share: three-vectors as plain
 * arrays and the taut-tape perimeter of a planar point set.
 */
export namespace AutoMovieHumanHandVector {
  /** A whole turn, radians. */
  export const TWO_PI = HUMAN_HAND_VECTOR_TWO_PI;

  /** The part of a vector across a unit heading, as a unit vector. */
  export function across(
    v: AutoMovieVector3Tuple,
    t: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return humanHandVectorAcross(v, t);
  }

  /** Mean of one coordinate of a ring of points. */
  export function mean(ring: AutoMovieVector3Tuple[], c: number): number {
    return humanHandVectorMean(ring, c);
  }

  /**
   * Perimeter of the convex hull of points in a plane (Andrew's monotone
   * chain): a taut tape drawn round the section, the way a tape measure reads
   * a girth.
   */
  export function hull(points: IAutoMovieHumanHandVector.HullPoints): number {
    return humanHandVectorHull(points);
  }
}
