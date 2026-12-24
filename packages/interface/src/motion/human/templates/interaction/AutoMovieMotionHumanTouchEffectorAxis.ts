/**
 * A hand axis at rest: the fingers' direction, the palm's facing, the
 * thumb's, or the axis of a cylinder the fist holds (`grasp`), or their
 * opposites. A held cylinder lies obliquely across the palm, from the heel on
 * the little finger's side to the index finger's knuckle (Napier 1956), so
 * its axis is the thumb's leaned toward the fingers.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export type AutoMovieMotionHumanTouchEffectorAxis =
  | "fingers"
  | "palm"
  | "thumb"
  | "grasp"
  | "-fingers"
  | "-palm"
  | "-thumb"
  | "-grasp";
