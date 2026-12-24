import type { IAutoMovieResolvedFrame } from "@automovie/interface";

import type { ITrackEnd } from "../motion-measuring/ITrackEnd";

/** Something of which a number is read by how it stands in another frame, such as an area or a volume. */
export interface ISeenPart {
  /** Its own frame. */
  readonly frame: IAutoMovieResolvedFrame;

  /** Its size, metres, which a step of its place is counted from. */
  readonly size: number;

  /** The number. */
  readonly read: (seen: Pick<ITrackEnd, "place" | "axes">) => number;
}
