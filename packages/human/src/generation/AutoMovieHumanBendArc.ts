import { humanBendArcHalf } from "../internal/kinematics/bend-arc/humanBendArcHalf";

/** Convert a geometric bend-radius condition into the engine's jointed-axis half arclength. */
export namespace AutoMovieHumanBendArc {
  /**
   * Half arclength whose peak curvature is `1/radius` for the engine's
   * quintic smoothstep angle law: kappa=theta*S'(t)/(2h), max S'=15/8,
   * hence h=15*radius*theta/16. A straight joint has no turn or set-back.
   * This is a geometric construction convention, not an anatomical coefficient.
   *
   * @evidence contracts/common.md#principled-implementation Derives arclength from the declared minimum bend radius and actual angle using the engine's documented quintic angle law.
   * @evidence contracts/common.md#clear-and-simple-design One conversion keeps a radius distinct from a turn's half arclength.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts No fitted multiplier, segment shortening or per-person adjustment admits an otherwise invalid path.
   * @evidence contracts/common.md#meaningful-documentation Gives the derivative maximum, equation, straight-joint case and evidence class.
   * @evidence contracts/performance.md#efficient-algorithms Fixed-size vector arithmetic per joint.
   * @evidence contracts/performance.md#reuse-equivalent-work The same conversion serves fingers, thumbs and their shared walk.
   * @evidence contracts/performance.md#bound-retention-and-release-resources Returns a scalar without retaining geometry.
   */
  export function half(
    before: readonly number[],
    joint: readonly number[],
    after: readonly number[],
    radius: number,
  ): number {
    return humanBendArcHalf(before, joint, after, radius);
  }
}
