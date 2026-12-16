import type {
  AutoMovieGripKind,
  AutoMovieHumanSide,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGraspUse,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { GraspStance } from "../body-kinematics/prepare-human-grasp-search/GraspStance";
import type { IStroke } from "../body-kinematics/prepare-human-grasp-search/IStroke";

/**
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
  time: number;
  /** The giving hand and forearm at the transfer, in world metres. */
  others?: readonly IAutoMovieCurlChainUntilContact.ICollider[];
  /** The fitted posture at closure, when the support joins a moving grip. */
  posture?: IAutoMovieMotionHumanPosture;
  /** The same hand's hanging elbow in world space at the opening posture. */
  openingBend?: IAutoMovieVector3;
  /** A driven handle must pass through the hand's material grip socket. */
  socket?: true;
  /** Later shoulder positions in the opening handle frame, in world axes. */
  shoulders?: readonly IAutoMovieVector3[];
  /** Later poses of a moving support, including the body that follows it. */
  course?: IStroke;
  /** Fixed support poses shared across all wrist turns of this course. */
  stances?: ReadonlyMap<IAutoMovieMotionHumanPosture, () => GraspStance>;
  /** The next action's material poses for the hand taking custody. */
  demands?: IAutoMovieMotionHumanActionContext.Demands;
  /**
   * The world motions the gripped prop makes after the closure to fixed
   * placements, each from its frame at the closure to its frame there.
   * The hand rides each rigidly, so the grasp is judged there too. None
   * when absent.
   */
  rides?: readonly IAutoMovieRigidTransform[];
}
