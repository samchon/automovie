import type { AutoMovieHumanoidBone } from "../../../../skeleton/AutoMovieHumanoidBone";

/** The `kind: "person"` variant of `Struck`. */
export interface IAutoMovieMotionHumanPropFlightStruckPerson {
  /** Impact target discriminant: person, prop or ground. */
  kind: "person";
  /** Scene subject id of the struck person or prop. */
  subject: string;
  /** Bone of the struck person carrying the impacted collider. */
  bone: AutoMovieHumanoidBone;
}
