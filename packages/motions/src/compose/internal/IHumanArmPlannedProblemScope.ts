import type {
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBody,
  IAutoMoviePoseResolution,
} from "@automovie/interface";
import type { motionHumanArmPlannedReads } from "./motionHumanArmPlannedReads";

/*
 * What an arms' plan builds its problem from.
 */
export interface IHumanArmPlannedProblemScope {
  /*
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /*
   * The span's instants.
   */
  span: IAutoMovieMotionHumanArmPlanned.ISpan;

  /*
   * The arms.
   */
  carries: readonly IAutoMovieMotionHumanArmPlanned.IPlanned[];

  /*
   * An instant's posture and pose (`motionHumanArmPlannedReads`).
   */
  at: motionHumanArmPlannedReads.IReads["at"];

  /*
   * An arm's goal (`motionHumanArmPlannedReads`).
   */
  aimed: motionHumanArmPlannedReads.IReads["aimed"];

  /*
   * An instant's base (`motionHumanArmPlannedReads`).
   */
  base: motionHumanArmPlannedReads.IReads["base"];

  /*
   * Whether an arm holds (`motionHumanArmPlannedReads`).
   */
  holding: motionHumanArmPlannedReads.IReads["holding"];

  /*
   * A blend's longest arc (`motionHumanArmPlannedReads`).
   */
  travel: motionHumanArmPlannedReads.IReads["travel"];

  /*
   * The plan's exact forward-kinematics preparation.
   */
  resolution: IAutoMoviePoseResolution.Getter;

  /*
   * The least waypoints a second (`AutoMovieMotionHumanArmPlanned.LEAST`).
   */
  least: number;

  /*
   * The farthest probe's travel between two waypoints of a first cut, metres.
   */
  spacing: number;
}
