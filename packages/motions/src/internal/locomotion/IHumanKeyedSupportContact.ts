import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** One anatomical contact bound to its target reader and action window. */
export interface IHumanKeyedSupportContact {
  index: number;
  start: number;
  end: number;
  lift: number;
  friction: number | undefined;
  /** A stationary target's single admitted frame, shared by all keys. */
  fixed: IAutoMovieRigidTransform | undefined;
  wholeFoot: boolean;
  /** An anatomical grip socket may turn about its stationary material point. */
  gripSocket?: true;
  /** Restated from the entry, and let go as the first stated contact opens. */
  entered?: true;
  /** A described seat, whose frame faces the way the sitter does. */
  seat?: true;
  /**
   * The contact's place is not stated: the posture at `decided` settles it along
   * the frame axes of `free`, and the other axes hold. Settled when absent.
   */
  unplaced?: {
    /** The action second whose posture settles the place. */
    decided: number;

    /** The frame axes the posture settles. */
    free: readonly ("x" | "z")[];
  };
  /** The stated share of the body's weight and the action seconds it is borne over. */
  load?: {
    share: number;
    start: number;
    end: number;
  };
  frame: IAutoMovieHumanoidSurfaces.IFrame;
  window: IAutoMovieMotionHumanPreparedContact;
  at(
    t: number,
  ): IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, null>;
}
