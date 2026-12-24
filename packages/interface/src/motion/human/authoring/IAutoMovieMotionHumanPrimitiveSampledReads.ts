import type { AutoMovieMotionHumanChannel } from "../performance/AutoMovieMotionHumanChannel";

/**
 * A writer's channel demands selected by action second.
 *
 * The composition binds the listed channel sets before sampling. It calls
 * `select` only when the writer contributes to the requested channels.
 *
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
 */
export interface IAutoMovieMotionHumanPrimitiveSampledReads {
  /** Discriminant of a sampled channel set. */
  readonly type: "sampled";

  /** The channel sets in the order returned by `select`. */
  readonly options: readonly (readonly AutoMovieMotionHumanChannel[])[];

  /** The zero-based index of the required set for the written action second. */
  readonly select: (t: number) => number;
}
