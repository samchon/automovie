import type {
  IAutoMovieMotionHumanSupport,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** One interval in which a part of the body bears on one place. */
export interface IGaitContact {
  /** The part that bears. */
  effector: IAutoMovieMotionHumanSupport.Part;

  /** The second it lands; the plan's start for a part borne on entry. */
  start: number;

  /** The second it leaves; the plan's end for a part that stays. */
  end: number;

  /**
   * The contact's frame: origin in the middle of the bearing surface, +Y out of
   * the support, +Z along the foot or the hand. `null` when the pose decides it.
   */
  place: IAutoMovieRigidTransform | null;

  /** Whether the part keeps its turn about the support's normal. */
  turn: "held" | "free";
}
