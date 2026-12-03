import type {
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

/*
 * One key posture.
 */
export interface IHumanGoalKey {
  /* Whether it rests here or passes through. */
  type: "stop" | "pass";

  /* The motion's second. */
  time: number;

  /* The posture, its goals the same in every key. */
  posture: IAutoMovieMotionHumanPosture;
}

export namespace IHumanGoalKey {
  /* A key posture as it is displayed. */
  export interface IShown extends IHumanGoalKey {
    /* The pose that meets its goals. */
    pose: IAutoMoviePose;
  }
}
