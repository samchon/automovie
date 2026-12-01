import type {
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";
import type {
  IHumanArmPlannedRefusal,
  humanArmPlannedPlanned,
} from "./AutoMovieMotionHumanArmPlanned";
import type { humanArmTrajectoryTrajectory } from "./AutoMovieMotionHumanArmTrajectory";
import type { IHumanArmPlannedProblemReaders } from "./IHumanArmPlannedProblemReaders";
import type { IHumanArmPlannedReads } from "./motionHumanArmPlannedReads";

/*
 * What an arms' plan solves with.
 */
export interface IHumanArmPlannedSolveScope {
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
   * The group's handover; nothing is read or kept when absent.
   */
  plan: Parameters<typeof humanArmPlannedPlanned>[4];

  /*
   * The laid trajectory (`humanArmTrajectoryTrajectory`).
   */
  laid: ReturnType<typeof humanArmTrajectoryTrajectory>;

  /*
   * An arm's own fit (`motionHumanArmPlannedReads`).
   */
  fitted: IHumanArmPlannedReads["fitted"];

  /*
   * An arm's goal (`motionHumanArmPlannedReads`).
   */
  aimed: IHumanArmPlannedReads["aimed"];

  /*
   * The posture without the planned arms
   * (`motionHumanArmPlannedReads`).
   */
  without: IHumanArmPlannedReads["without"];

  /*
   * Each instant's posture read (`motionHumanArmPlannedReads`).
   */
  read: IHumanArmPlannedReads["read"];

  /*
   * Each instant's base (`motionHumanArmPlannedReads`).
   */
  bases: IHumanArmPlannedReads["bases"];

  /*
   * Each instant's finger states (`motionHumanArmPlannedReads`).
   */
  fingers: IHumanArmPlannedReads["fingers"];

  /*
   * The optimiser's waypoints (`motionHumanArmPlannedProblem`).
   */
  times: IHumanArmPlannedProblemReaders["times"];

  /*
   * The waypoints' cut (`motionHumanArmPlannedProblem`).
   */
  waypoints: IHumanArmPlannedProblemReaders["waypoints"];

  /*
   * The problem (`motionHumanArmPlannedProblem`).
   */
  problem: IHumanArmPlannedProblemReaders["problem"];

  /*
   * The guesses' setter (`motionHumanArmPlannedProblem`).
   */
  guess: IHumanArmPlannedProblemReaders["guess"];

  /*
   * Where the plan in scope names a refusing group
   * (`humanArmPlannedWithin`).
   * Returns: The refusal record; none outside a plan or when none is asked.
   */
  refusal: () => IHumanArmPlannedRefusal | undefined;

  /*
   * The planner, for each arm's own plan
   * (`humanArmPlannedPlanned`).
   */
  planned: typeof humanArmPlannedPlanned;
}
