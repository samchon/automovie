import type { IAutoMovieMotionHumanHeldWork } from "./IAutoMovieMotionHumanHeldWork";

/**
 * The free hand moves an articulation while the holding hand stays still.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanHeldWorkPushed
  extends IAutoMovieMotionHumanHeldWork.IBase {
  /** Discriminator: a push. */
  type: "push";

  /** The articulations the push drives. */
  drive: readonly IAutoMovieMotionHumanHeldWork.IDrive[];

  /**
   * The free hand's grip on a moving articulation, as on an umbrella's
   * runner. The holding hand stays still while the other moves the part.
   */
  push: string;

  /** Absent from a push. */
  at?: never;

  /** Absent from a push. */
  take?: never;
}
