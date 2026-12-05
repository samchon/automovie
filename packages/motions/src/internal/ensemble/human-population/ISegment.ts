import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

/**
 * What a take reads of a placed action: its name and placement, its plan's
 * events, length and contacts, and its body and entry state.
 */
export type ISegment = Pick<
  IAutoMovieMotionHumanSegment,
  "index" | "name" | "offset" | "entryTime" | "end"
> & {
  motion: Pick<
    IAutoMovieMotionHumanSegment["motion"],
    "events" | "end" | "contacts"
  >;
  context: Pick<IAutoMovieMotionHumanSegment["context"], "body" | "entry">;
};
