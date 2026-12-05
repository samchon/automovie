/*
 * The race walk: a walk driven to a run's speed without a flight. World
 * Athletics rule TR54.2 defines it: one foot is always on the ground, and the
 * advancing leg is straight from its first contact until it passes under the
 * body. So the swing takes almost the whole step and the double support shrinks
 * to a sliver (`SWING`), the pelvis barely rises (the flattened bob, `BOB`),
 * and the arms pump with the elbows near a right angle (`ARMS`). Its speed is a
 * Froude number of `FROUDE`, about 2.9 m/s on a 0.93 m hip, a club walker's
 * pace (elite 20 km walkers keep near 4 m/s on longer steps than the walk's hip
 * range admits here).
 *
 * Not yet: the pelvis's transverse rotation that lengthens the elite step, and
 * a stance knee locked straight by its own rule rather than by the walk's
 * contact flexion.
 */
/**
 * The race walk's Froude number (provisional, a club walker's speed).
 */
export const HUMAN_RACE_GAIT_FROUDE: number = 0.9;
