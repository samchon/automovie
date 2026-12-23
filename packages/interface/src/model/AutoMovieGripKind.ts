/**
 * How a hand holds an object at a grip affordance, chosen from a closed set
 * instead of finger angles.
 *
 * The five opposition classes follow Cutkosky 1989 and Feix et al. 2016 (GRASP
 * taxonomy):
 *
 * - `"power"`: palm and flexed fingers wrap the object, the thumb closing over
 * them. - `"precision"`: the thumb pad opposes the finger pads, palm clear. -
 * `"lateral"`: the thumb pad presses the object against the side of the bent
 * index finger. - `"hook"`: the fingers flex round the object with no thumb. -
 * `"two-hand"`: both hands, each in a power grip at its own affordance.
 *
 * Digit closure is solved against the object, never authored.
 *
 * @todo Waits for the engine to use any declared site and joint with any
 *   effector whose shape and load fit. Then a site with its contact shape, or a
 *   joint, replaces this type.
 */
export type AutoMovieGripKind =
  | "power"
  | "precision"
  | "lateral"
  | "hook"
  | "two-hand";
