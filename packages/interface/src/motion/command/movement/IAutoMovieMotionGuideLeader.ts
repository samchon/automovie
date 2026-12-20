import type { IAutoMovieMotionGroundSource } from "../../IAutoMovieMotionGroundSource";
import type { IAutoMovieMotionMovement } from "./IAutoMovieMotionMovement";

/** The hitch of another moving entity, on that entity's film clock. */
export interface IAutoMovieMotionGuideLeader {
  /** Follow a leader. */
  readonly type: "leader";

  /** The movement whose last body leads, forward or backing. */
  readonly leader: IAutoMovieMotionMovement;

  /** The leader's site the drawbar is coupled to. */
  readonly site: string;

  /** The film second the tow begins, the leader's start when absent. */
  readonly start?: number;

  /** The film second the tow ends, the leader's end when absent. */
  readonly end?: number;

  /** Omission requests the leader's support. Refuse when it is unavailable. */
  readonly surface?: IAutoMovieMotionGroundSource;
}
