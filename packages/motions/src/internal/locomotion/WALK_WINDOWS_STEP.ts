/*
 * What a stepping gait declares of its footstep plan, as shares of its length:
 * each named instant, and the floor contacts, each foot's stance a `plant` but
 * for the spans in which the foot spins on its ball, which are a `pivot` on its
 * toe pad.
 *
 * A pelvis turned from a stance foot further than the hip rotates is taken by
 * spinning on the ball of that foot (`walkReach.pelvis`), as a person spins on
 * the stance foot in a spin turn (Hase and Stein 1999). The foot then turns on
 * the floor about its toe pad, so it is declared as turning about the contact
 * there, never as fixed.
 */

/**
 * The spacing, seconds, at which a stance is read for its spin: half a frame
 * at 60 frames a second.
 */
export const WALK_WINDOWS_STEP: number = 1 / 120;
