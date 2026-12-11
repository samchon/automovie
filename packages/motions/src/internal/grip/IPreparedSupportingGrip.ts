import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** The rigid prop's supporting grip, bound to the opposite hand's custody. */
export interface IPreparedSupportingGrip {
  /** The material site in the carrying hand's frame. */
  target: IAutoMovieMotionFrameTarget;

  /** The closure on the fitted body, used by the grasp search. */
  fit(time: number): IFittedSupportingGrip;
}

/** The fitted posture and posed grip and prop readers. */
interface IFittedSupportingGrip {
  posture: IAutoMovieMotionHumanPosture;
  frame: IAutoMovieRigidTransform;
  site: IAutoMovieRigidTransform;
  reader: IAutoMovieMotionHumanPropReader;
}
