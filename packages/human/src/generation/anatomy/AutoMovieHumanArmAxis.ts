import type {
  IAutoMovieHumanArmAxis,
  IAutoMovieHumanArmBones,
  IAutoMovieViewAxis,
} from "@automovie/interface";

import { humanArmAxisObserved } from "../../internal/arm/arm-axis/humanArmAxisObserved";
import { humanArmAxisWalk } from "../../internal/arm/arm-axis/humanArmAxisWalk";

/**
 * The arm's axis: the bone polyline from the shoulder centre through the elbow
 * centre to the wrist centre and on past the wrist, its corner rounded at the
 * elbow.
 *
 * The heading turns from the humerus onto the forearm over a length of twice
 * `softness` elbow radii (generalization.md: scale the elbow's turn with the
 * elbow's radius), by a smoothstep share renormalised; the walk is the integral
 * of that heading, so the axis has no break in position or tangent. Where the
 * turn is centred is solved so the walk's two straight runs, on the humerus and
 * on the forearm, meet exactly at the elbow centre: the turn's walk runs inside
 * the corner, and the joint centres stay the bones'. Positions inside the turn
 * are the cubic Hermite of samples every {@link STEP} mm with the heading as
 * their derivative, so the axis is C1 and its second derivative follows the
 * heading's turn.
 *
 * The parameter is the walk's arclength from the shoulder centre; it runs on
 * above the shoulder centre (negative) and past the wrist along the forearm.
 */
export namespace AutoMovieHumanArmAxis {
  /**
   * Keep the original section planes at their archived stations. Natural
   * splines continue their origins and directions between measurements; the
   * analytic jet differentiates the orthonormalized chart actually used.
   */
  export function observed(
    planes: readonly IAutoMovieHumanArmAxis.IFixedChart[],
  ): IAutoMovieViewAxis.IAxis {
    return humanArmAxisObserved(planes);
  }

  /**
   * The walk for a side's bones.
   *
   * @param bones The bones, left frame.
   * @param soft Half the turn's length, mm.
   */
  export function walk(
    bones: IAutoMovieHumanArmBones.IBones,
    soft: number,
  ): IAutoMovieHumanArmAxis.IAxis {
    return humanArmAxisWalk(bones, soft);
  }
}
