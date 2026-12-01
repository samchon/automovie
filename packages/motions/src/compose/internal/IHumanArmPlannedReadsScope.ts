import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePoseResolution,
} from "@automovie/interface";
import type { IHumanArmPlannedReadEntry } from "./IHumanArmPlannedReadEntry";

/*
 * What the readings of an arms' plan read and what they are.
 */
/*
 * What an arms' plan builds its readings from.
 */
export interface IHumanArmPlannedReadsScope {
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
   * The prefix posture at any second.
   */
  before: IAutoMovieMotionHumanActionPlan["posture"];

  /*
   * The plan's exact forward-kinematics preparation.
   */
  resolution: IAutoMoviePoseResolution.Getter;

  /*
   * The plan's range-of-motion projector.
   */
  projection: IAutoMovieMotionHumanPosture.Projection;

  /*
   * The values the planner reads each goal family at, by the family's key
   * (`IAutoMovieHumanLimbGoal.IFamily`): a goal whose family has values here
   * is read as the family's goal at them. Absent, every goal is read as the
   * law writes it.
   */
  choice?: ReadonlyMap<string, readonly number[]>;

  /*
   * The instants' postures so far already read for the same plan
   * (`IReads.read`), shared by a reading at other family values: they leave
   * the planned arms out, so no choice changes them.
   */
  known?: Map<number, IHumanArmPlannedReadEntry>;
}
