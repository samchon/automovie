import type {
  AutoMovieGripKind,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanGraspUse,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/*
 * The grasp asked: the prop, its affordance, the hand, the grip kind, the
 * later use (none when absent) and the closing second since the action's
 * start.
 */
export interface IHumanGripChoiceProps {
  prop: string;
  site: string;
  side: AutoMovieHumanSide;
  grip?: AutoMovieGripKind;
  use?: IAutoMovieMotionHumanGraspUse.IUse;
  seconds: number;
  /*
   * The world motions the gripped prop makes after the closure to fixed
   * placements, each from its frame at the closure to its frame there.
   * The hand rides each rigidly, so the grasp is judged there too. None
   * when absent.
   */
  rides?: readonly IAutoMovieRigidTransform[];
}
