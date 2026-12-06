import type { IHumanTrunkPoseRhythm as IRhythm } from "./IHumanTrunkPoseRhythm";

/*
 * The trunk's one solver: every pose operation that leans, turns, sinks, bows
 * or counterbalances the body above the legs, behind the public owner
 * `AutoMovieMotionHumanTrunk`.
 *
 * It holds every trunk operation the laws once kept in their own owners: the
 * lumbopelvic rhythm and the hip room, the tilts and pivots about the hips,
 * the crouch, the turn pulse and the counterbalance, the range-share turn
 * with the head righted, and the least hip hinge that brings work within the
 * arms. Its spinal members share a lean or a twist over the spinal joints
 * within their ranges (`distribute`, `bend`, `twist`), which the public
 * owner's `spine` share and turn use.
 *
 * Every operation is a pure function of its inputs: no state is kept between
 * reads, so any second reads alone.
 */
/* ------------------------------------------------------------------------
 * The lumbopelvic rhythm and the hip room
 * ---------------------------------------------------------------------- */

/**
 * Shares of a forward trunk inclination taken by the pelvis, the lumbar spine
 * and the thorax: at full forward bending about 40 degrees of lumbar flexion
 * against 70 of hip flexion (Esola et al. 1996, Spine 21:71), so the pelvis
 * takes 0.64 and the spine 0.36, split 0.28 lumbar and 0.08 thoracic.
 */
export const HUMAN_TRUNK_POSE_RHYTHM: Readonly<IRhythm> = {
  pelvis: 0.64,
  lumbar: 0.28,
  thorax: 0.08,
};
