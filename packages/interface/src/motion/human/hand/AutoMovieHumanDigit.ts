/**
 * A thumb or finger identified by the performer's own side. Digit goals and
 * motion channel claims use the same closed vocabulary.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export type AutoMovieHumanDigit =
  | "leftThumb"
  | "leftIndex"
  | "leftMiddle"
  | "leftRing"
  | "leftLittle"
  | "rightThumb"
  | "rightIndex"
  | "rightMiddle"
  | "rightRing"
  | "rightLittle";
