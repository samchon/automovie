import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionFrameTargetSite } from "../../../frame/IAutoMovieMotionFrameTargetSite";

/** A body that leaves a moving support, such as a swing's seat or a horse. */
export interface IAutoMovieMotionHumanFlightCarried {
  /** The variant's tag. */
  type: "carried";

  /** The support that carried the body until the flight opens. */
  by: IAutoMovieMotionFrameTargetSite;

  /** The velocity a push adds in the support's frame, m/s. None when absent. */
  push?: IAutoMovieVector3;
}
