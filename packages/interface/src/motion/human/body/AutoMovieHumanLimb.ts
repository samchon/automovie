/**
 * An anatomical limb identified by the performer's own side. Motion channel
 * ownership, limb goals and posture fitting use this closed vocabulary.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export type AutoMovieHumanLimb =
  | "leftArm"
  | "rightArm"
  | "leftLeg"
  | "rightLeg";
