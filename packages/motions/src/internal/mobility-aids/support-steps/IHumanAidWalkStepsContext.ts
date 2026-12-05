import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

/*
 * The aided walk's steps.
 */
/** The skill and draw streams the station preparation reads. */
export type IHumanAidWalkStepsContext = Pick<
  IAutoMovieMotionHumanActionContext,
  "skill" | "random"
>;
