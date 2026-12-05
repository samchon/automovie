import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IHumanArmPlannedReadEntry } from "./IHumanArmPlannedReadEntry";
import type { IHumanArmPlannedReadsArm } from "./IHumanArmPlannedReadsArm";

/*
 * What the readings of an arms' plan read and what they are.
 */
/**
 * What an arms' plan builds its readings from.
 */
export interface IHumanArmPlannedReadsScope {
  /**
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The span's instants.
   */
  span: IAutoMovieMotionHumanArmPlanned.ISpan;

  /**
   * The arms, each with the place of its goal's family among the chosen ones.
   */
  arms: readonly IHumanArmPlannedReadsArm[];

  /**
   * The prefix posture at any second.
   */
  before: IAutoMovieMotionHumanActionPlan["posture"];

  /**
   * The plan's range-of-motion projector.
   */
  projection: IAutoMovieMotionHumanPosture.Projection;

  /**
   * The goals' families the planner chose for and each one's values, in their
   * order (`IAutoMovieHumanLimbGoal.IFamily`): a goal whose family is one of
   * them is read as the family's goal at its values. Absent, every goal is read
   * as the law writes it.
   */
  choice?: {
    families: readonly IAutoMovieHumanLimbGoal.IFamily[];
    values: readonly (readonly number[])[];
  };

  /**
   * The instants' postures so far already read for the same plan
   * (`IReads.read`), shared by a reading at other family values: they leave
   * the planned arms out, so no choice changes them.
   */
  known?: IHumanArmPlannedReadEntry[];
}
