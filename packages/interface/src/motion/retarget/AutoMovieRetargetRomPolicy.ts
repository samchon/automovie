/**
 * Target bone constraints override canonical humanoid range-of-motion limits,
 * as getConstraint and validateMotion apply them during retarget admission.
 *
 * @todo Waits for the engine to map one joint tree to another by data. Then any
 *   joint tree, and that mapping, replace this type.
 */
export type AutoMovieRetargetRomPolicy =
  "target-override-then-default-humanoid";
