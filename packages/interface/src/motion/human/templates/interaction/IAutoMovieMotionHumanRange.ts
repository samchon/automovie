import type { AutoMovieHumanoidBone } from "../../../../skeleton/AutoMovieHumanoidBone";
import type { AutoMovieMotionHumanRangeShareAmount } from "./AutoMovieMotionHumanRangeShareAmount";
import type { IAutoMovieMotionHumanRangeExplicit } from "./IAutoMovieMotionHumanRangeExplicit";
import type { IAutoMovieMotionHumanRangeLevelSource } from "./IAutoMovieMotionHumanRangeLevelSource";
import type { IAutoMovieMotionHumanRangeSavedExplicit } from "./IAutoMovieMotionHumanRangeSavedExplicit";

/**
 * Amounts by level: how far a joint turns as a share of its range of motion,
 * how far the trunk leans as a share of the reach's lean limit, and how far the
 * root shifts as a share of the stature.
 *
 * A law states `"light"` neck flexion and the joint's own range supplies the
 * degrees, so one word fits a neck and a knee: a level is a share of the
 * distance from the joint's rest (0 degrees) to the limit of the named motion
 * in `AutoMovieCoreDefaultHumanoidRom`. The limit a motion reads:
 *
 * | Motion      | Limit           |
 * | ----------- | --------------- |
 * | `flexion`   | `flexion.max`   |
 * | `extension` | `flexion.min`   |
 * | `abduction` | `abduction.max` |
 * | `adduction` | `abduction.min` |
 * | `external`  | `twist.max`     |
 * | `internal`  | `twist.min`     |
 *
 * The result is signed as the posture's clinical angles are, so an extension is
 * negative.
 *
 * An amount has three rungs: a level, a level with a scale in [0.5, 1.5], or
 * explicit degrees (a magnitude, signed by the motion) with their source.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanRange {
  /** A direction a joint turns in, by its clinical name. */
  export type Motion =
    | "flexion"
    | "extension"
    | "abduction"
    | "adduction"
    | "external"
    | "internal";

  /** Inputs for reading one direction of the default humanoid joint range. */
  export interface ILimit {
    /** Humanoid bone whose default clinical range to read. */
    readonly bone: AutoMovieHumanoidBone;

    /** Clinical direction selecting an endpoint of the bone's range. */
    readonly motion: Motion;
  }

  /** An amount on one of three rungs. */
  export type Amount =
    | AutoMovieMotionHumanRangeShareAmount
    | IAutoMovieMotionHumanRangeExplicit
    | IAutoMovieMotionHumanRangeSavedExplicit;

  /** A tagged amount on any of the three rungs. */
  export type IAmountSource =
    | IAutoMovieMotionHumanRangeLevelSource
    | IAutoMovieMotionHumanRangeExplicit;
}
