import type { AutoMovieHumanoidBone } from "../../../../skeleton/AutoMovieHumanoidBone";

/**
 * The `kind: "person"` variant of `Struck`.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanPropFlightStruckPerson {
  /** Impact target discriminant: person, prop or ground. */
  kind: "person";
  /** Scene subject id of the struck person or prop. */
  subject: string;
  /** Bone of the struck person carrying the impacted collider. */
  bone: AutoMovieHumanoidBone;
}
