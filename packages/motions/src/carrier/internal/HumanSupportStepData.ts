import type { IAutoMovieVector3 } from "@automovie/interface";

export namespace HumanSupportStepData {
  /*
   * Seconds over which a foot's share of the body eases from its plant into its
   * swing (provisional staging).
   */
  export const EASE: number = 0.1;

  /*
   * World vertical.
   */
  export const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
}
