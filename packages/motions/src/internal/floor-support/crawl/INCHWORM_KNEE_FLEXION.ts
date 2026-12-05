/*
 * The inchworm's posture at a placement of its hands and feet, by its
 * middle-plane chain (`crawlChain`): the stated posture each stance of the walk
 * is solved from and kept nearest (`HumanSupport.IStance.prefer`), so the
 * whole-body fit starts at the chain's own shape instead of the standing it
 * would otherwise climb down from, where its l1 merit can stop at a stationary
 * point of the violation that meets no contact (Nocedal and Wright 2006,
 * chapter 17).
 *
 * The body pitches as the chain's trunk lies, each foot pivoted on its ball
 * with the heel lifted as the chain lifts it and the knee bent toward the front
 * of the leg by `KNEE` of the shank (provisional), each palm laid flat on the
 * floor at its place; the posture is then resolved to joint angles.
 */
/**
 * How far the knee's bend point lies before the straight leg's middle, as a
 * share of the shank (provisional).
 */
export const INCHWORM_KNEE_FLEXION: number = 0.25;
