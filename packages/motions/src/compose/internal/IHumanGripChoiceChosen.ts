import type {
  AutoMovieGripKind,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanHand,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IAutoMovieMotionContactFreedom } from "@automovie/interface";

/*
 * The chosen grasp: the wrist, the grip kind, the part's colliders, the
 * grasped width and the freedom the affordance leaves at that wrist.
 */
export interface IHumanGripChoiceChosen {
  wrist: IAutoMovieMotionHumanHand.IWrist;
  /* The unit direction the hand arrives along, into the part, world. */
  approach: IAutoMovieVector3;
  grip: AutoMovieGripKind;
  colliders: IAutoMovieMotionHumanGrasp.ITarget["colliders"];
  aperture: number;
  freedom?: IAutoMovieMotionContactFreedom;
}
