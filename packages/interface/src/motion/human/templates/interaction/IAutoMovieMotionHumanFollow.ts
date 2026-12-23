import type { AutoMovieMotionHumanChannel } from "../../performance/AutoMovieMotionHumanChannel";

/**
 * A channel whose writer follows another performer live over a window of its
 * plan (an arm that tracks a partner's region a feedback delay earlier): inside
 * the window, reading the channel reads that partner.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanFollow {
  /** The channel. */
  channel: AutoMovieMotionHumanChannel;

  /** Seconds since the plan's start from which its writer follows. */
  start: number;

  /** Seconds since the plan's start until which its writer follows. */
  end: number;
}
