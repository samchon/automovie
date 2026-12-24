import type { AutoMovieHumanoidBone, AutoMovieHumanJointName } from "@automovie/interface";

/** One bone of a finger with what its place in the hand says of it. */
export interface IHumanPhalanx {
  readonly bone: AutoMovieHumanoidBone & AutoMovieHumanJointName;
  readonly side: "left" | "right";
  readonly spread: 1 | -1;
  readonly rolled: boolean;
  /** Nothing follows this bone. */
  readonly last: boolean;
}
