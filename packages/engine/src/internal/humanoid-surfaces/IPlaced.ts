import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * Actual world observations owned only by one extent calculation.
 */
export interface IPlaced {
  /*
   * Original region key, preserving callback/output order.
   */
  name: AutoMovieHumanoidRegion;

  /*
   * Existing region bone passed to the caller's breadth reader.
   */
  bone: AutoMovieHumanoidBone;

  /*
   * Fresh world point in metres.
   */
  point: IAutoMovieVector3;

  /*
   * Fresh world-facing direction used by the existing positive-dot gate.
   */
  normal: IAutoMovieVector3;
}
