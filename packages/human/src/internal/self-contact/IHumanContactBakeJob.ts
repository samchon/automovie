import type { AutoMovieHumanoidBone } from "@automovie/interface";

/** One hinge joint's contact-bake domain and active region pairs. */
export interface IHumanContactBakeJob {
  readonly joint: number;
  readonly bone: AutoMovieHumanoidBone;
  readonly pairs: readonly (readonly [number, number])[];
  readonly limit: number;
}
