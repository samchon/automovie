/**
 * Starting standing posture preset for a performer before their first action.
 *
 * - `"relaxed"` (default): upright quiet stand with arms hanging clear of the thighs.
 * - `"athletic"`: knees flexed, hips lowered over planted feet, slight forward
 *   trunk pitch, elbows bent and hands ready ahead of the waist (basketball,
 *   field sports, active staging without opening in attention-pose).
 * - `"guarded"`: athletic knee bend over planted staggered feet with both hands
 *   raised into a defensive guard keyed to the performer's dominant side.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export type AutoMovieMotionHumanReadyStance = "relaxed" | "athletic" | "guarded";
