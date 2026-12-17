import type {
  IAutoMovieExternalMotionNodeInspection,
  IAutoMovieTrack,
} from "@automovie/interface";

/** Ordered translation channels precede ordered intrinsic rotations. */
export interface IBvhJoint {
  node: IAutoMovieExternalMotionNodeInspection;
  position: ("x" | "y" | "z")[];
  rotation: ("x" | "y" | "z")[];
  translationTrack?: IAutoMovieTrack;
  rotationTrack?: IAutoMovieTrack;
}
