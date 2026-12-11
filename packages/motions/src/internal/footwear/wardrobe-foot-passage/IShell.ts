import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** Fixed shell semantics shared by every foot presentation. */
export interface IShell {
  opening: IAutoMovieAffordance;
  wear: IAutoMovieAffordance;
  pull: IAutoMovieAffordance;
  fingerHeight: (
    shoe: IAutoMovieRigidTransform,
    wrist: IAutoMovieMotionHumanHand.IWrist,
    rolled: boolean,
  ) => number;
  wrist: (shoe: IAutoMovieRigidTransform) => IAutoMovieMotionHumanHand.IWrist;
  clearWrist?: (
    shoe: IAutoMovieRigidTransform,
    support: IAutoMovieMotionHumanPosture,
    wrist: IAutoMovieMotionHumanHand.IWrist,
    groundY: number,
  ) => IAutoMovieMotionHumanHand.IWrist;
}
