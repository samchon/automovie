import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { HUMAN_MOTION_AUDIT_LIMITS } from "../human-motion-verdict/HUMAN_MOTION_AUDIT_LIMITS";
import { ZERO_TUPLE } from "../reference-frames/ZERO_TUPLE";
import type { IJointReach } from "./IJointReach";
import type { JointAngles } from "./JointAngles";
import { SCAN } from "./SCAN";

/**
 * The shares a blend's scan reads, enough that no arm can sink, between two of
 * them, more than the audit's self-penetration allowance
 * (`HUMAN_MOTION_AUDIT_LIMITS.tangle`, 10 mm) deeper into the trunk, a
 * thigh or the other arm than it lies at the nearer one; never fewer than
 * `SCAN`.
 *
 * A floor law blends its keys linearly in clinical joint angles
 * (`prepareHumanShapeBlend`) and carries the whole body rigidly, which moves
 * nothing against itself. Over the whole blend a joint turns by at most the sum
 * of its three angle differences, and its turn moves a point it carries,
 * relative to every point it does not, no faster than that turn times the
 * point's distance from the joint. That distance never exceeds the joint's
 * reach: the sum of the joint-to-joint lengths down the chain to the farthest
 * arm or obstacle collider it carries, plus that collider's extent from its own
 * joint, the same in every pose. So the depth of any arm collider in any
 * obstacle changes, per unit of blend weight, by at most the sum over the
 * joints of turn times reach, `L`, and between readings 1/N apart a dip is at
 * most L/(2N) deeper than the shallower reading around it: N is the least count
 * that keeps that within the allowance.
 */
export function prepareSamples(
  reached: readonly IJointReach[],
): (
  from: IAutoMovieMotionHumanPosture,
  to: IAutoMovieMotionHumanPosture,
) => number {
  const allowance: number = 2 * HUMAN_MOTION_AUDIT_LIMITS.tangle;
  return (
    from: IAutoMovieMotionHumanPosture,
    to: IAutoMovieMotionHumanPosture,
  ): number => {
    let rate: number = 0;
    const fromAngles: Readonly<Record<string, JointAngles | undefined>> =
      from.joints;
    const toAngles: Readonly<Record<string, JointAngles | undefined>> =
      to.joints;
    for (const { bone, reach } of reached) {
      const a: JointAngles = fromAngles[bone] ?? ZERO_TUPLE;
      const b: JointAngles = toAngles[bone] ?? ZERO_TUPLE;
      rate +=
        (((Math.abs(a[0] - b[0]) +
          Math.abs(a[1] - b[1]) +
          Math.abs(a[2] - b[2])) *
          Math.PI) /
          180) *
        reach;
    }
    return Math.max(SCAN, Math.ceil(rate / allowance));
  };
}
