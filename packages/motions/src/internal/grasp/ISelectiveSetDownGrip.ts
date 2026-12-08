import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** One hand's two-item grip: each box's frame in the wrist's frame and the digit angles. */
export interface ISelectiveSetDownGrip {
  selected: IAutoMovieRigidTransform;
  retained: IAutoMovieRigidTransform;
  joints: IAutoMovieMotionHumanPosture["joints"];

  /** The middle, ring and little fingers tucked while the pinch works alone. */
  tucked: IAutoMovieMotionHumanPosture["joints"];
}
