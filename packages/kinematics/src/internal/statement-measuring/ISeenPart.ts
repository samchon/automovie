import type { IAutoMovieResolvedFrame } from "@automovie/interface";

import type { ITrackEnd } from "../motion-measuring/ITrackEnd";

/** Something of which a number is read by how it stands in another frame, such as an area or a volume. */
export interface ISeenPart {
  /** Its own frame. */
  readonly frame: IAutoMovieResolvedFrame;

  /**
   * Bounds of the number at the original placement. When requested, write the
   * midpoint's change per metre and radian about the part origin in base axes.
   */
  readonly read: (
    seen: Pick<ITrackEnd, "place" | "axes">,
    change?: Float64Array,
  ) => readonly [number, number];
}
