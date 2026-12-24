import type { AutoMovieHumanoidBone } from "@automovie/interface";

/** One hinge joint's contact-bake domain and active region pairs. */
export interface IHumanContactBakeJob {
  readonly bone: AutoMovieHumanoidBone;
  readonly pairs: readonly (readonly [number, number])[];

  /** The bends at which the skin folds, from the least to the greatest, degrees. One of them is 0 where the joint folds to one side. */
  readonly range: readonly [from: number, to: number];
}
