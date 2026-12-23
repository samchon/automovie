/**
 * A four-legged animal's limb, also the id of its foot's effector.
 *
 * @todo Waits for the engine to play a periodic schedule of contacts for any
 *   number of ends. Then that schedule replaces this gait.
 */
export type AutoMovieQuadrupedLimb =
  | "leftFore"
  | "rightFore"
  | "leftHind"
  | "rightHind";
