/*
 * The lowering a stepping leg asks of the root (`walkReach.ground`): the drop
 * that lets it reach its ankle with the knee bent at least `KNEE`
 * (`prepareHumanPostureShort`), floored at the leg's whole length of slack.
 */

/**
 * The least knee flexion of a planted or reaching leg, degrees: held at 10
 * until the posture's lowering (`lowerHumanPosture`) limits the reach softly
 * (soft IK, Nicholas 2009), after which it is the posture's own
 * `HUMAN_POSTURE_KNEE` (5, Perry and Burnfield). Near a straight knee the
 * knee moves cot(flexion) times as far as the hip-to-ankle distance changes,
 * 11.4 at 5° against 5.7 at 10°, and a hard floor at 5° measured a small
 * woman's knee jumping 21 mm in a frame of a sideways stagger. The run reads
 * this floor too, through the walk's ground solve and descent claims it
 * shares (`walk.locomote`), not through a cadence of its own.
 */
export const WALK_REACH_SHORT_KNEE: number = 10;
