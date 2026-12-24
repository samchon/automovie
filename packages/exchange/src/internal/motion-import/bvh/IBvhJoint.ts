import type {
  IAutoMovieExternalMotionNodeInspection,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IBvhChannel } from "./IBvhChannel";

/** One joint with its channels in file order. */
export interface IBvhJoint {
  node: IAutoMovieExternalMotionNodeInspection;

  /** Declared `OFFSET` in the file's own units and axes. */
  offset: IAutoMovieVector3;

  /**
   * Channels in the order each motion row lists them, `null` for one that names no
   * known motion but still takes its column.
   */
  channels: (IBvhChannel | null)[];
}
