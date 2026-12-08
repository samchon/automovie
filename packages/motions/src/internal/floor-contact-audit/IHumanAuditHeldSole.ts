import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The sole point held at an instant, in world metres. */
export interface IHumanAuditHeldSole {
  /**
   * The socket's name, or `contact` for a declared rest-frame point.
   */
  key: "contact" | IAutoMovieMotionHumanFoot.ISocket["socket"];

  /**
   * Where it is, world metres.
   */
  point: IAutoMovieVector3;
}
