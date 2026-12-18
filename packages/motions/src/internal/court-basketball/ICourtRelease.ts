import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionManner,
} from "@automovie/interface";
import type { CourtReleaseInstant } from "./CourtReleaseInstant";

/** A held ball released from planted feet. */
export interface ICourtRelease {
  /** The ball. */
  ball: string;

  /** Both hands, or the one named; the one that holds the ball when unnamed. */
  hands: "both" | { one: AutoMovieHumanSide | undefined };

  /** Seconds to the ready position. */
  prepare: number;

  /** Seconds from there to the release. */
  attack: number;

  /** The hips' drop, a share of the stature. */
  depth: number;

  /** Degrees the trunk leans forward. */
  lean: number;

  /** Whether the body rises with the release instead of at the end. */
  rises?: true;

  /** Where a hand is at each key, with the ball or beside it. */
  goal: (
    side: AutoMovieHumanSide,
    key: "ready" | "stroke" | "strokeEnd",
    held: boolean,
  ) => IAutoMovieMotionHumanEffectorGoal;

  /** The elbows' bend; as the arms need when absent. */
  elbow?: IAutoMovieMotionHumanReach.IElbow;

  /** Where the head looks; nowhere when absent. */
  watch?: IAutoMovieMotionFrameTarget;

  /** Where the ball goes. */
  aim: IAutoMovieMotionHumanCustody.IAim<CourtReleaseInstant>;

  /** The pace of the delivery. */
  manner: IAutoMovieMotionManner | undefined;
}
