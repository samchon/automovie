import type { IAutoMovieMotionFrameTargetSite, IAutoMovieVector3, IAutoMovieRigidTransform } from "@automovie/interface";

/** A button whose faces and collider share one rigid motion. */
export interface IHumanTurningButton {
  subject: string;
  slider: string;
  hinge: string;
  from: number;
  to: number;
  angleFrom: number;
  angleTo: number;
  thumb: IAutoMovieMotionFrameTargetSite;
  index: IAutoMovieMotionFrameTargetSite;
  indexLocal: IAutoMovieVector3;
  first: IAutoMovieRigidTransform;
  last: IAutoMovieRigidTransform;
  frame(share: number): IAutoMovieRigidTransform;
}
