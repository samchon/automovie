import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanJointTransition,
} from "@automovie/interface";

import { HUMAN_JOINT_TRANSITION_SECTORS } from "../../internal/joint/joint-transition/HUMAN_JOINT_TRANSITION_SECTORS";
import { HUMAN_JOINT_TRANSITION_STRETCH } from "../../internal/joint/joint-transition/HUMAN_JOINT_TRANSITION_STRETCH";
import { humanJointTransitionHalf } from "../../internal/joint/joint-transition/humanJointTransitionHalf";
import { humanJointTransitionMeasure } from "../../internal/joint/joint-transition/humanJointTransitionMeasure";

/**
 * A joint's transition piece: the skin between two rigid shaft pieces, its
 * half width per sector round the joint.
 *
 * Two bones blended as dual quaternions about their joint turn a point by
 * phi(w), whose slope at an even share is `4 tan(theta / 4)` for the joint's
 * turn theta (derived from the normalized blend of Kavan 2008). Skin rho from
 * the joint then stretches by `1 + rho |dphi/dw| |grad w|` on the opening side
 * and turns over on the closing side once that term passes 1. Skin tears past
 * a principal stretch of 2 (Ní Annaidh 2012), so a step of peak slope `SLOPE`
 * per half width h keeps the bound where `h >= 4 tan(theta / 4) SLOPE rho /
 * (STRETCH - 1)`. Each sector round the joint reads its own farthest skin, so
 * a thin side turns on a short ramp and only the thick side gets the length
 * its stretch needs; two harmonics of the angle carry the sectors, raised by
 * their largest shortfall so the profile covers every sector.
 */
export namespace AutoMovieHumanJointTransition {
  /**
   * Principal stretch a ramp may give the skin at its joint's whole turn. Skin
   * fails in tension at a strain of 0.54 +- 0.17 (Ní Annaidh 2012), so 2 is a
   * tear for nearly all of it.
   */
  export const STRETCH = HUMAN_JOINT_TRANSITION_STRETCH;

  /**
   * Sectors a ramp's farthest skin is read in round its joint, 30 degrees
   * each (convention): enough to separate the opening and closing sides of a
   * hinge and the front and back of the hip, which two harmonics then carry.
   */
  export const SECTORS = HUMAN_JOINT_TRANSITION_SECTORS;

  /**
   * Measure a transition's half width per sector.
   *
   * @param input The samples, the plane and the joint's turn.
   * @returns The sector profile; its `most` is the widest sector's half.
   */
  export function measure(
    input: IAutoMovieHumanJointTransition.IMeasure,
  ): IAutoMovieHumanJointTransition.ISectors {
    return humanJointTransitionMeasure(input);
  }

  /**
   * A transition's half width toward a point.
   *
   * @param sectors The transition's profile.
   * @param r The point from the plane's point, metres.
   * @returns The half width in that sector, metres.
   */
  export function half(
    sectors: IAutoMovieHumanJointTransition.ISectors,
    r: AutoMovieVector3Tuple,
  ): number {
    return humanJointTransitionHalf(sectors, r);
  }
}
