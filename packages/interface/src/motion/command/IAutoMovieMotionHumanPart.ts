import type { IAutoMovieMotionHumanPartLie } from "./IAutoMovieMotionHumanPartLie";
import type { IAutoMovieMotionHumanPartEnteredStanding } from "./IAutoMovieMotionHumanPartEnteredStanding";
import type { IAutoMovieMotionHumanPartAdd } from "./IAutoMovieMotionHumanPartAdd";
import type { IAutoMovieMotionHumanPartHandSequence } from "./IAutoMovieMotionHumanPartHandSequence";
import type { IAutoMovieMotionHumanPartOf } from "./IAutoMovieMotionHumanPartOf";
import type { IAutoMovieMotionHumanPartClaim } from "./IAutoMovieMotionHumanPartClaim";
import type { IAutoMovieMotionHumanPartEntered } from "./IAutoMovieMotionHumanPartEntered";
import type { IAutoMovieMotionHumanPartInput } from "./IAutoMovieMotionHumanPartInput";
import type { IAutoMovieMotionHumanPartPrepared } from "./IAutoMovieMotionHumanPartPrepared";
import type { IAutoMovieMotionHumanPartSlot } from "./IAutoMovieMotionHumanPartSlot";

/** One command or reference supplying a whole part outcome. */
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
