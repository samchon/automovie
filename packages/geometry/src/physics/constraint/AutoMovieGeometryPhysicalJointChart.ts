import type {
  IAutoMoviePhysicalJointAxis,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareJointChartAngles } from "../../internal/physical-joint-chart/prepareJointChartAngles";
import { prepareJointChartCompose } from "../../internal/physical-joint-chart/prepareJointChartCompose";
import { prepareJointChartDirections } from "../../internal/physical-joint-chart/prepareJointChartDirections";
import { prepareJointChartNearest } from "../../internal/physical-joint-chart/prepareJointChartNearest";

/**
 * A joint's sequential chart `q = R_i(a) R_j(b) R_k(c)` over ordered axes.
 *
 * Shoemake's decomposition (1994, Graphics Gems IV), `s` being +1 for a
 * cyclic order and -1 otherwise: `sin b = s M[i][k]`,
 * `a = atan2(-s M[j][k], M[k][k])` and `c = atan2(-s M[i][j], M[i][i])`;
 * at `cos b = 0` the whole turn goes to the first axis.
 */
export namespace AutoMovieGeometryPhysicalJointChart {
  /**
   * The three angles of a rotation in the order's chart.
   *
   * @param order Three distinct joint-frame axes, in composition order.
   * @returns From a unit quaternion, the angles about `order[0]`, `order[1]`
   *   and `order[2]`, radians.
   */
  export function prepareAngles(
    order: readonly IAutoMoviePhysicalJointAxis["axis"][],
  ): (rotation: IAutoMovieQuaternion) => number[] {
    return prepareJointChartAngles(order);
  }

  /**
   * A joint's angles of a rotation in its chart.
   *
   * A joint whose locked axes lead its order (an elbow's adduction before its
   * flexion and twist, a knee's two before its flexion) moves only on `R_j(b)
   * R_k(c)`, or `R_k(c)`: its free angles are read on that family directly, the
   * locked ones zero. The last axis's image `R e_k` is turned about `e_j` by `b
   * = atan2(R e_k . (e_j x e_k), R e_k . e_k)`, since `R_j(b) e_k = cos b e_k +
   * sin b (e_j x e_k)`, and `c` is the twist about `e_k` of what is left,
   * `R_j(-b) R` (the swing-twist decomposition, Dobrowolski 2015, "Swing-twist
   * decomposition in Clifford algebra"). On the family this is the chart's own
   * reading; off it, it drops the locked turn the way the solver's position
   * pass removes it. Unlike the Tait-Bryan extraction, it has no singularity at
   * a quarter turn of the middle axis: an elbow flexed a right angle has its
   * middle axis there, where the extraction trades the locked first angle
   * against the twist and reads a locked turn of 120 degrees in a joint that
   * has none.
   *
   * Any other joint is read by the extraction, of the chart's two triples that
   * give the rotation (`(a, b, c)` and `(a + pi, pi - b, c + pi)`, each wrapped
   * into a turn about zero), the one nearest the joint's ranges: the least
   * summed distance of each angle from its free axis's range, or from zero for
   * a locked axis. A middle angle past a quarter turn, which the extraction
   * folds back, is then read as the rig composes it.
   *
   * Either way, an angle and the same angle a whole turn either way are one
   * rotation, so each is read at the turn nearest its range: a half turn on a
   * range ending at -pi reads -pi, whichever sign the rounding gave it.
   *
   * @param joint The joint's chart and free axes.
   * @returns From a unit quaternion, the angles, in the chart's order, radians.
   * @throws {Error} When the joint declares no chart.
   */
  export function prepareNearest(
    joint: AutoMovieGeometryPhysicalJointChart.IJoint,
  ): (rotation: IAutoMovieQuaternion) => number[] {
    return prepareJointChartNearest(joint);
  }

  /**
   * The rotation of three angles in the order's chart.
   *
   * @param order Three distinct joint-frame axes, in composition order.
   * @returns From the angles about them, radians, the unit quaternion
   *   `R_order[0] R_order[1] R_order[2]`.
   */
  export function prepareCompose(
    order: readonly IAutoMoviePhysicalJointAxis["axis"][],
  ): (values: readonly number[]) => IAutoMovieQuaternion {
    return prepareJointChartCompose(order);
  }

  /**
   * Prepare the chart axes' joint-frame directions at a rotation.
   *
   * Each axis is turned by the rotations composed before it: the joint's
   * motion subspace there.
   *
   * @param order Three distinct joint-frame axes, in composition order.
   * @returns From the rotation's angles, as `prepareAngles` reads them, each
   *   axis's current direction, in `order`'s order.
   */
  export function prepareDirections(
    order: readonly IAutoMoviePhysicalJointAxis["axis"][],
  ): (values: readonly number[]) => IAutoMovieVector3[] {
    return prepareJointChartDirections(order);
  }

  /** What a chart reading needs of a joint: free-axis ranges and any chart. */
  export interface IJoint {
    /** The free axes and their ranges, radians. */
    axes: readonly IRange[];

    /** The chart's composition order; none for a joint without a chart. */
    order?: readonly IAutoMoviePhysicalJointAxis["axis"][];
  }

  /** A free axis and its range, radians. */
  export type IRange = Pick<
    IAutoMoviePhysicalJointAxis,
    "axis" | "minimum" | "maximum"
  >;
}
