/**
 * The carries in which the carried body trails on the floor.
 *
 * In the armpit drag the upper back lies reclined against the dragger's front.
 * In the collar drag the body lies on its back, its head between the dragger's
 * forearms, pulled by the clothing behind the neck. In the ankle drag it lies on
 * its back and is pulled feet first by both ankles. After the American Red Cross,
 * First Aid/CPR/AED Participant's Manual, emergency moves.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanCarriedDrag {
  /** A drag's name. */
  export type Name = "armpitDrag" | "collarDrag" | "ankleDrag";
}
