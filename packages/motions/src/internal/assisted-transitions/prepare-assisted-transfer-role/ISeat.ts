import type {
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieMotionHumanSeated,
} from "@automovie/interface";

/**
 * A named seat of the transfer: its site, its frame at the action's start,
 * the station along its front edge and into it, its heading change from the
 * entry, its front edge point and the seat record the seated actions read.
 */
export interface ISeat {
  site: IAutoMovieMotionFrameTargetSite;
  frame: IAutoMovieRigidTransform;
  along: number;
  station: number;
  turn: number;
  edge: IAutoMovieVector3;
  seat: IAutoMovieMotionHumanSeated.ISeat;
}
