import type { IAutoMovieMotionHumanPose } from "@automovie/interface";

import type { IExerciseMove } from "./IExerciseMove";

/**
 * One lift of a weight from the floor to the shoulders or overhead, by the positions at
 * which its taught phases end.
 */
export interface IFloorLift {
  /** Before the lift, the weight on the floor. */
  readonly start: Shape;

  /** The end of the first pull: the knees straight, the trunk as it was. */
  readonly pulled: Shape;

  /** The end of the transition: the knees bent again under the weight. */
  readonly power: Shape;

  /** The end of the second pull: hips, knees and ankles straight, the shoulders shrugged. */
  readonly extended: Shape;

  /** The feet land under the weight. */
  readonly received: Shape;

  /** The lowest position in which it is caught. */
  readonly caught: Shape;

  /** Stood up with the weight. */
  readonly stood: Shape;

  /** Passed on the way down, the weight at the thighs. */
  readonly lowered: Shape;

  /** The weight's places while it hangs from the arms and once it is caught. */
  readonly weight: {
    readonly pulled: IExerciseMove.Place;
    readonly power: IExerciseMove.Place;
    readonly caught: IExerciseMove.Place;
  };
}

type Shape = IAutoMovieMotionHumanPose.IBodyShape;
