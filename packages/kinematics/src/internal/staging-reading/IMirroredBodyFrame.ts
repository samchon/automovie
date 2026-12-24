import type {
  IAutoMovieFrameBody,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** The image of a frame of the mirrored body, and what turns its axes into the mirrored ones. */
export interface IMirroredBodyFrame {
  /** The link or site that is the image. */
  readonly image: IAutoMovieFrameBody;

  /** The mirrored frame in it. */
  readonly by: IAutoMovieRigidTransform;
}
