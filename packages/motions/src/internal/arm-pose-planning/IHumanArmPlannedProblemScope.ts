import type {
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import type { IHumanArmPlannedReads } from "./IHumanArmPlannedReads";
import type { prepareProjectHumanLimb } from "./prepareProjectHumanLimb";

/**
 * What an arms' plan builds its problem from.
 */
export interface IHumanArmPlannedProblemScope {
  /**
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The span's instants.
   */
  span: IAutoMovieMotionHumanArmPlanned.ISpan;

  /**
   * The arms.
   */
  carries: readonly IAutoMovieMotionHumanArmPlanned.IPlanned[];

  /**
   * An instant's posture and pose (`motionHumanArmPlannedReads`).
   */
  at: IHumanArmPlannedReads["at"];

  /**
   * An arm's goal (`motionHumanArmPlannedReads`).
   */
  aimed: IHumanArmPlannedReads["aimed"];

  /**
   * An instant's base (`motionHumanArmPlannedReads`).
   */
  base: IHumanArmPlannedReads["base"];

  /**
   * Whether an arm holds (`motionHumanArmPlannedReads`).
   */
  holding: IHumanArmPlannedReads["holding"];

  /**
   * A blend's longest arc (`motionHumanArmPlannedReads`).
   */
  travel: IHumanArmPlannedReads["travel"];

  /**
   * The farthest probe's travel between two waypoints of a first cut, metres.
   */
  spacing: number;

  /** One arm on an unchanging prefix with one time-independent goal. */
  steady?: true;

  /** Reuse the plan's rig when a hold prescribes a terminal swivel. */
  fits?: readonly ReturnType<typeof prepareProjectHumanLimb>[];
}
