import type {
  IAutoMovieMotionHumanContactWindowGround,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanFoot,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** The three placements shared by both directions of the raised transfer. */
export interface IHumanFootPedalTransfer {
  entry: IAutoMovieMotionHumanFoot.IPlacement;
  rest: IAutoMovieMotionHumanFoot.IPlacement;
  apex: IAutoMovieMotionHumanFoot.IPlacement;
  support: IAutoMovieMotionHumanContactWindowGround;
  plant: IAutoMovieMotionHumanEntryState.ISupport;
  admit(
    displayed: IAutoMovieRigidTransform,
    target?: IAutoMovieMotionHumanFoot.IPlacement,
  ): void;
}
