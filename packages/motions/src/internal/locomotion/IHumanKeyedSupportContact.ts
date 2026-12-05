import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** One anatomical contact bound to its target reader and action window. */
export interface IHumanKeyedSupportContact {
  index: number;
  start: number;
  end: number;
  lift: number;
  friction: number | undefined;
  fixed: boolean;
  wholeFoot: boolean;
  frame: IAutoMovieHumanoidSurfaces.IFrame;
  window: IAutoMovieMotionHumanPreparedContact;
  at(t: number): IAutoMovieRigidTransform;
}
