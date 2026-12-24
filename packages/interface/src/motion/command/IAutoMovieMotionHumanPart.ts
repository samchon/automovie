import type { IAutoMovieMotionHumanPartAdd } from "./IAutoMovieMotionHumanPartAdd";
import type { IAutoMovieMotionHumanPartClaim } from "./IAutoMovieMotionHumanPartClaim";
import type { IAutoMovieMotionHumanPartEntered } from "./IAutoMovieMotionHumanPartEntered";
import type { IAutoMovieMotionHumanPartEnteredStanding } from "./IAutoMovieMotionHumanPartEnteredStanding";
import type { IAutoMovieMotionHumanPartHandSequence } from "./IAutoMovieMotionHumanPartHandSequence";
import type { IAutoMovieMotionHumanPartInput } from "./IAutoMovieMotionHumanPartInput";
import type { IAutoMovieMotionHumanPartLie } from "./IAutoMovieMotionHumanPartLie";
import type { IAutoMovieMotionHumanPartOf } from "./IAutoMovieMotionHumanPartOf";
import type { IAutoMovieMotionHumanPartPrepared } from "./IAutoMovieMotionHumanPartPrepared";
import type { IAutoMovieMotionHumanPartSlot } from "./IAutoMovieMotionHumanPartSlot";

/**
 * One command or reference supplying a whole part outcome.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export type IAutoMovieMotionHumanPart<Instant extends string = string> =
  | IAutoMovieMotionHumanPartLie
  | IAutoMovieMotionHumanPartAdd<Instant>
  | IAutoMovieMotionHumanPartHandSequence<Instant>
  | IAutoMovieMotionHumanPartOf<Instant>
  | IAutoMovieMotionHumanPartClaim<Instant>
  | IAutoMovieMotionHumanPartEntered
  | IAutoMovieMotionHumanPartEnteredStanding
  | IAutoMovieMotionHumanPartInput
  | IAutoMovieMotionHumanPartPrepared
  | IAutoMovieMotionHumanPartSlot;
