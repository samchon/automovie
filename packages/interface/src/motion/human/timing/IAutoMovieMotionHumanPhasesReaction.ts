import type { IAutoMovieMotionPerformance } from "../../IAutoMovieMotionPerformance";
import type { IAutoMovieMotionHumanDefenceOutcome } from "../templates/interaction/IAutoMovieMotionHumanDefenceOutcome";
import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanReading } from "./IAutoMovieMotionHumanReading";

/**
 * The time a performer takes to read another placed action before answering it.
 *
 * It is a simple reaction time drawn at the performer's skill, less the
 * anticipation the skill buys from what the other action shows beforehand
 * (`IAutoMovieMotionHumanWeapon.IStrike.telegraph`). It opens at that action's
 * start and never ends before this action opens.
 *
 * An answer already in place at the decisive event is in time, one at least
 * half made is late and any other fails. A stated outcome is met with a
 * reaction time and an anticipation that the skill allows, or refused with the
 * outcomes they reach.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanPhasesReaction {
  /** The variant's tag. */
  type: "reaction";

  /** The anchor of the action answered. */
  against: IAutoMovieMotionPerformance.IActionKey;

  /** The event the answer must be in place by; its decisive event when absent. */
  event?: string;

  /**
   * How fast the performer reads the other action, as measured for this kind of
   * answer; the discipline's reaction to a thing seen when absent.
   */
  reading?: IAutoMovieMotionHumanReading;

  /** How long the answering movement takes. */
  movement: IAutoMovieMotionHumanPhases.Length;

  /** The outcome the author asks for; the performer's own when absent. */
  outcome?: IAutoMovieMotionHumanDefenceOutcome.Outcome;
}
