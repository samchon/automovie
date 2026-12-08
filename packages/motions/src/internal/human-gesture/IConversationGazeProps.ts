import type { IAutoMovieMotionHumanLook } from "@automovie/interface";

/**
 * One participant's glance plan toward a fixed partner: the glance plan with
 * the partner named once for every turn and the last gaze never released.
 */
export interface IConversationGazeProps extends Omit<
  IAutoMovieMotionHumanLook.IGlances,
  "partner" | "release"
> {
  /** The partner every turn looks toward. */
  partner: string;
}
