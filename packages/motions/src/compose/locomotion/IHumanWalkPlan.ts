import type { AutoMovieHumanSide, IAutoMovieVector3 } from "@automovie/interface";

/*
 * A walk's footfalls as data, seconds counted from the first foot's leaving
 * (`planHumanWalk`).
 */
export interface IHumanWalkPlan {
  /*
   * Seconds one step takes.
   */
  period: number;

  /*
   * Metres one step covers.
   */
  stride: number;

  /*
   * Seconds to the last foot's landing.
   */
  seconds: number;

  /*
   * The stance each foot starts in, the one that leaves first before the other.
   */
  entered: readonly [IHumanWalkPlan.IPrint, IHumanWalkPlan.IPrint];

  /*
   * The steps in time order; the last one closes the feet.
   */
  steps: readonly IHumanWalkPlan.IStep[];
}
export namespace IHumanWalkPlan {
  /*
   * A foot flat on the ground.
   */
  export interface IPrint {
    /*
     * The foot.
     */
    side: AutoMovieHumanSide;

    /*
     * Its ankle, world metres.
     */
    ankle: IAutoMovieVector3;

    /*
     * Its heading, degrees about +Y.
     */
    yaw: number;
  }

  /*
   * One step.
   */
  export interface IStep extends IPrint {
    /*
     * The second the foot leaves.
     */
    lifts: number;

    /*
     * The second it lands.
     */
    lands: number;

    /*
     * The path's point midway between the two feet as it lands, on the ground.
     */
    middle: IAutoMovieVector3;

    /*
     * The body's heading there, degrees about +Y.
     */
    heading: number;
  }
}
