import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

/**
 * What a sole point reads of a body: its rest joints and its sockets.
 */
export type IHumanFootOffsetBody = Pick<IAutoMovieMotionHumanBody, "rest" | "surfaces">;
