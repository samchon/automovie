import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
} from "@automovie/interface";

/**
 * The held legs' readers.
 */
export interface IPrepareSupportHeldLegsReader {
  /**
   * The lowest collider of the held legs fitted on a posture, world metres.
   */
  lowest(
    posture: IAutoMovieMotionHumanPosture,
    near?: IAutoMovieMotionHumanResolveHumanPosture.INear,
  ): number;

  /**
   * The held legs' seeds as the resolver fits them on a posture.
   */
  seeds(
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanResolveHumanPosture.INear;

  /**
   * Two seeds' swivels carried at a ratio, the shorter way round on a common
   * branch.
   */
  prepareBetween(
    a: IAutoMovieMotionHumanResolveHumanPosture.INear,
    b: IAutoMovieMotionHumanResolveHumanPosture.INear,
  ): (w: number) => IAutoMovieMotionHumanResolveHumanPosture.INear;
}
