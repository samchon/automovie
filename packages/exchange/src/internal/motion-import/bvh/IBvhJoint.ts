import type {
  IAutoMovieExternalMotionNodeInspection,
  IAutoMovieTrack,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IBvhChannel } from "./IBvhChannel";

/** One joint with its channels in file order. */
export interface IBvhJoint {
  node: IAutoMovieExternalMotionNodeInspection;

  /** Declared `OFFSET` in the file's own units and axes. */
  offset: IAutoMovieVector3;

  /** Channels in the order each motion row lists them. */
  channels: IBvhChannel[];

  translationTrack?: IAutoMovieTrack;
  rotationTrack?: IAutoMovieTrack;
  scaleTrack?: IAutoMovieTrack;
}
