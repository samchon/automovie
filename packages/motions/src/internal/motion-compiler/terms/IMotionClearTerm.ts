import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanClearance,
  IAutoMovieMotionHumanPartKeepClear,
} from "@automovie/interface";

import type { IMotionTermBase } from "./IMotionTermBase";

/**
 * Parts of the body, and props they hold, keep a margin from an obstacle over
 * the whole interval.
 *
 * TrajOpt's `CollisionTermInfo` with the margin of its `TrajOptCollisionConfig`.
 */
export interface IMotionClearTerm<
  Instant extends string = string,
> extends IMotionTermBase<Instant> {
  /** Discriminator. */
  readonly type: "clear";

  /** The bones whose shapes are kept clear. */
  readonly parts: readonly AutoMovieHumanoidBone[];

  /** The surface regions kept clear instead of whole parts; none when absent. */
  readonly regions?: readonly AutoMovieHumanoidRegion[];

  /** The held props kept clear with them; none when absent. */
  readonly held?: readonly string[];

  /** What they stay clear of. */
  readonly obstacle:
    | IAutoMovieMotionHumanClearance.ISubject
    | IAutoMovieMotionHumanPartKeepClear.ISurface
    | IAutoMovieMotionHumanPartKeepClear.IEntity
    | IAutoMovieMotionHumanPartKeepClear.IAperture
    | IAutoMovieMotionHumanPartKeepClear.IOpening;

  /** Metres between them; the default gap when absent. */
  readonly margin?: number;
}
