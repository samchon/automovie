import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type { IAutoMovieStagingResult } from "@automovie/interface";

/** Shape one rise and one fall of the speed. */
export namespace AutoMovieKinematicsEasedStep {
  /** What is asked. */
  export interface IProps {
    /**
     * Share of the whole movement at which it is fastest, from one third to two
     * thirds.
     */
    readonly peak: number;

    /** Where in the movement its target is met. */
    readonly meets: IShare | IProduct;
  }

  /** At a known share. */
  export interface IShare {
    /** The variant. */
    readonly type: "share";

    /** Share of the whole movement, above 0 and at most 1. */
    readonly share: number;
  }

  /** Where a speed is reached. */
  export interface IProduct {
    /** The variant. */
    readonly type: "product";

    /**
     * Speed at the target times the time up to it, over the way up to it. 0 for
     * rest.
     */
    readonly product: number;
  }

  /** The step from 0 to 1 over the share of the time. */
  export interface IStep {
    /** Shares at which one cubic piece passes into the next one. */
    readonly bends: readonly [first: number, second: number];

    /** The third derivative in each of the three pieces. */
    readonly thirds: readonly [first: number, second: number, third: number];

    /** The greatest speed over the mean one. */
    readonly greatest: number;

    /** The share at which the target is met. */
    readonly share: number;

    /** How much of the step is done there. */
    readonly done: number;

    /**
     * Speed there times the time up to it, over the way up to it. With two of the
     * three it gives the third one: a time, or the way back to a turning point.
     */
    readonly product: number;
  }

  /**
   * Give the step and what holds where its target is met.
   *
   * The step has no jump of the acceleration, and speed and acceleration are 0 at
   * both ends. The product is 3 in the first piece and falls from there to 0 at the
   * end, so one product below 3 belongs to one share.
   *
   * It refuses a product of 3 and more, because the target could then be met with
   * that speed only by going back first. All who
   * need a time, a share or a turning point read this one function, so they never
   * differ. The cost is a formula, and one root of a formula for a product.
   */
  export function shape(props: IProps): IAutoMovieStagingResult<IStep> {
    // @todo Place both bends for the least change of acceleration at this peak, scale
    // the three pieces to a step of 1 and find the share of a product. The times of
    // moments, the timing of ways and the laying of approaches read it.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsEasedStep.shape", props);
  }
}
