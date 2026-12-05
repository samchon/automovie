import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLieDown,
} from "@automovie/interface";

/*
 * The `contacts` of `lieDown.plan`, built from what that plan prepared.
 */

/**
 * What `lieDown.plan` prepared for its `contacts`.
 */
export interface ILieDownContactsPrepared {
  /**
   * Body carrying the displayed colliders.
   */
  body: IAutoMovieMotionHumanBody;
  /**
   * The intended lying position.
   */
  position: IAutoMovieMotionHumanLieDown.Position;
  /**
   * The `sitting` `lieDown.plan` prepared.
   */
  sitting: boolean;

  /**
   * The `settled` `lieDown.plan` prepared.
   */
  settled: number;
}
