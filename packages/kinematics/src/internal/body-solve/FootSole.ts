import type { AutoMovieHumanoidBone, IAutoMovieVector3 } from "@automovie/interface";

/** The heel, ball and toe of a foot, each in the frame of the bone that carries it. */
export type FootSole = readonly {
  readonly bone: AutoMovieHumanoidBone;
  readonly local: IAutoMovieVector3;
}[];
