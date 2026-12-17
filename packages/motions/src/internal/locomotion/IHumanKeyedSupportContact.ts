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
  frame: IAutoMovieHumanoidSurfaces.IFrame;
  window: IAutoMovieMotionHumanPreparedContact;
  at(
    t: number,
  ): IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, null>;
}
