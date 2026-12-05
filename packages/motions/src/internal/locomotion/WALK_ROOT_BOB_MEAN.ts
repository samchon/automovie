import { WALK_ROOT_BOB } from "./WALK_ROOT_BOB";

/**
 * How far the walking pelvis's mean lies under its standing height at full
 * gait at the reference hip, metres: one `BOB` down, so the pelvis rises to
 * its standing height at mid-stance, where the stance leg stands straight
 * over its foot as an inverted pendulum's, and falls `2 BOB` below it at
 * double support (the inverted-pendulum stance of walking, Cavagna, Heglund
 * and Taylor 1977, Am J Physiol 233:R243).
 */
export const WALK_ROOT_BOB_MEAN: number = -WALK_ROOT_BOB;
