/*
 * Backward hip travel to support the body's segmental centre (Winter, ch. 4).
 * The closest boundary suffices (Hof et al. 2005). The planted legs may move
 * during fitting, so a rigid correction is checked on the actual pose.
 */

/**
 * How far back the balance search looks unless told otherwise, hip heights:
 * the shift of a trunk pitched over hips that stand over the feet.
 */
export const HUMAN_BALANCE_RANGE: number = 0.4;
