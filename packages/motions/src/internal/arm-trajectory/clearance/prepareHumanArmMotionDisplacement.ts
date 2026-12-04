import type { IHumanArmMotionBoundReach } from "./IHumanArmMotionBoundReach";
import type { IHumanArmMotionBoundChain } from "./IHumanArmMotionBoundChain";
import type { IHumanArmSegmentMotion } from "./IHumanArmSegmentMotion";
import { measureHumanArmSegmentMotions } from "./measureHumanArmSegmentMotions";

/*
 * How far the points an arm's validity reads can move between two of its
 * configurations, and the conservative advancement that certifies a
 * configuration valid from another's reading without reading it (Mirtich 1996,
 * "Impulse-based Dynamic Simulation of Rigid Body Systems", PhD thesis, UC
 * Berkeley, ch. 2; FCL's `continuousCollideConservativeAdvancement`,
 * flexible-collision-library/fcl ae86ecde788086110f8a4cea54ae1949df8a21d3,
 * include/fcl/narrowphase/continuous_collision-inl.h line 305, BSD-3-Clause).
 *
 * A reading of a configuration settles every pair's excess, `1000 (allowance -
 * gap)`, from above (`IHumanArmExcess`), a pair its screen leaves
 * unread by the screen's own gap (every allowance is no more than zero). A
 * pair the waypoint never reads (`reachable`, `related`, a shared grasp) is
 * left unread whatever the coordinates, so it binds no margin. A gap moves no
 * more than the points of the arm that bound it (a probe's distance from a
 * shape, and a rigid shape's signed distance from a point, are 1-Lipschitz in
 * the motion), so another configuration whose segments' points move less than
 * their pairs' margins, `TOLERANCE` less those bounds, keeps every pair within
 * `TOLERANCE`: a segment's pairs against the body by its own points' motion,
 * the two arms' pairs by both arms' together. Its coordinate terms are read
 * themselves. Allowances belong to the waypoint, so only a configuration read
 * at the same waypoint is certified, and the task points that bind a hold
 * itself are always read.
 *
 * The motion bound is FCL's for an interpolated rigid motion
 * (`TBVMotionBoundVisitorVisitImpl<S, RSS<S>, InterpMotion<S>>::run`,
 * include/fcl/math/motion/tbv_motion_bound_visitor-inl.h lines 228-261 at the
 * same commit): a reference point's travel plus the rotation times the
 * farthest point's distance from it, applied to each segment of the arm with
 * its joint as the reference. Between two rotations of angle `theta` apart a
 * point at distance `r` moves along the chord `2 r sin(theta / 2)`, which the
 * quaternions' dot product gives in closed form.
 */

/**
 * An upper bound on how far any point the reading reads on an arm moves
 * between two of its chains in one frame, metres: over its segments, the
 * joint's travel plus the segment's reach times the chord of its rotation.
 * Parameter reach: The arm's reach in that frame.
 * Returns: The reader of the bound at the two chains.
 */
export function prepareHumanArmMotionDisplacement(
  reach: IHumanArmMotionBoundReach,
): (from: IHumanArmMotionBoundChain, to: IHumanArmMotionBoundChain) => number {
  return (from: IHumanArmMotionBoundChain, to: IHumanArmMotionBoundChain): number => {
    const [upper, lower, hand]: [IHumanArmSegmentMotion, IHumanArmSegmentMotion, IHumanArmSegmentMotion] = measureHumanArmSegmentMotions(
      from,
      to,
    );
    return Math.max(
      upper.travel + reach.upper * upper.chord,
      lower.travel + reach.lower * lower.chord,
      hand.travel + reach.hand * hand.chord,
    );
  };
}
