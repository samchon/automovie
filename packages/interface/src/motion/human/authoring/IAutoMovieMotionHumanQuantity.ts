import type { IAutoMovieMotionHumanPhasesDefault } from "../timing/IAutoMovieMotionHumanPhasesDefault";
import type { IAutoMovieMotionHumanPhasesRanged } from "../timing/IAutoMovieMotionHumanPhasesRanged";
import type { IAutoMovieMotionHumanQuantityAnticipation } from "./IAutoMovieMotionHumanQuantityAnticipation";
import type { IAutoMovieMotionHumanQuantityBetween } from "./IAutoMovieMotionHumanQuantityBetween";
import type { IAutoMovieMotionHumanQuantityChoice } from "./IAutoMovieMotionHumanQuantityChoice";
import type { IAutoMovieMotionHumanQuantityFault } from "./IAutoMovieMotionHumanQuantityFault";
import type { IAutoMovieMotionHumanQuantityReaction } from "./IAutoMovieMotionHumanQuantityReaction";
import type { IAutoMovieMotionHumanQuantityScattered } from "./IAutoMovieMotionHumanQuantityScattered";

/**
 * A number the compiler settles for one performer and occurrence: a shared
 * default, or a value that skill, style and chance vary.
 *
 * Use it wherever an action would otherwise state a number drawn beforehand.
 * The compiler draws it once for each key and repeat, uses it in the field's
 * own unit and reports its source with the plan.
 *
 * @example
 *   // A stick raised between a novice's and an elite's height.
 *   const height: IAutoMovieMotionHumanQuantity = {
 *     type: "range",
 *     range: {
 *       key: "stickStrike.height",
 *       novice: 0.25,
 *       elite: 0.25,
 *       unit: "m",
 *       source: { type: "provisional", missing: "a measured stick-tip height" },
 *     },
 *   };
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
 */
export type IAutoMovieMotionHumanQuantity =
  | IAutoMovieMotionHumanPhasesDefault
  | IAutoMovieMotionHumanPhasesRanged
  | IAutoMovieMotionHumanQuantityBetween
  | IAutoMovieMotionHumanQuantityChoice
  | IAutoMovieMotionHumanQuantityReaction
  | IAutoMovieMotionHumanQuantityAnticipation
  | IAutoMovieMotionHumanQuantityFault
  | IAutoMovieMotionHumanQuantityScattered;
