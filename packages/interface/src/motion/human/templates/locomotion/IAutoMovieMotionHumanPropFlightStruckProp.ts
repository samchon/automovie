/**
 * The `kind: "prop"` variant of `Struck`.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanPropFlightStruckProp {
  /** Impact target discriminant: person, prop or ground. */
  kind: "prop";
  /** Scene subject id of the struck person or prop. */
  subject: string;
}
