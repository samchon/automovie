import type {
  IAutoMovieMotionHumanSupport,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IPrepareSupportKeyPreferredAnchor {
  contact: IAutoMovieMotionHumanSupport.IContact;
  at: IAutoMovieVector3;
}
