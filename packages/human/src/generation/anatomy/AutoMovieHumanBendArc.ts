import { humanBendArcHalf } from "../../internal/kinematics/bend-arc/humanBendArcHalf";

/** Convert a geometric bend-radius condition into the engine's jointed-axis half arclength. */
export namespace AutoMovieHumanBendArc {
  /**
   * Half arclength whose peak curvature is `1/radius` for the engine's
   * quintic smoothstep angle law: kappa=theta*S'(t)/(2h), max S'=15/8,
   * hence h=15*radius*theta/16. A straight joint has no turn or set-back.
   * This is a geometric construction convention, not an anatomical coefficient.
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
