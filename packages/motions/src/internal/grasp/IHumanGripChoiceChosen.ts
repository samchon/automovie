import type {
  AutoMovieGripKind,
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanHand,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The chosen grasp: the wrist, the grip kind, the part's colliders, the
 * grasped width and the freedom the affordance leaves at that wrist.
 */
export interface IHumanGripChoiceChosen {
  wrist: IAutoMovieMotionHumanHand.IWrist;
  /** Admitted digits at this exact wrist and these colliders, when screened. */
  closure?: IAutoMovieMotionHumanGrip.ICloseResult;
  /** The unit direction the hand arrives along, into the part, world. */
  approach: IAutoMovieVector3;
  grip: AutoMovieGripKind;
  colliders: IAutoMovieMotionHumanGrasp.ITarget["colliders"];
  aperture: number;
  fixedWrist?: true;
  freedom?: IAutoMovieMotionContactFreedom;
}
