import type { AutoMovieHumanoidBone } from "@automovie/interface";

/** A part of a body that a picture shows whole, on any person. */
export interface IHumanCaptureRegion {
  /** Short identifier in the captions. */
  readonly name: string;

  /** Bones whose own skin is shown, each by the skin that follows it most. */
  readonly bones?: readonly AutoMovieHumanoidBone[];

  /** Joints whose fold is shown: the skin that the bone and its parent both move. */
  readonly joints?: readonly AutoMovieHumanoidBone[];

  /** The bone that carries the frame of `bones`, so that the others move in the picture. */
  readonly fixed?: AutoMovieHumanoidBone;

  /** The views from which it is shown unless a group states others. */
  readonly from: readonly string[];
}
