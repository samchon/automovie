import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

/** A solver segment and whether the window takes it. */
export interface IHumanAuditOwnedSegment {
  bone: string;
  part: IAutoMovieMotionHumanContactWindow["part"] | undefined;
  taken: boolean;
}
