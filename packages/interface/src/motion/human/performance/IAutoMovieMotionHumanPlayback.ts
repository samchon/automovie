import type { IAutoMovieMotionError } from "../../../errors/IAutoMovieMotionError";
import type { IAutoMoviePhysicalCoupledTargetError } from "../../../errors/IAutoMoviePhysicalCoupledTargetError";
import type { IAutoMoviePhysicalSimulationError } from "../../../errors/IAutoMoviePhysicalSimulationError";
import type { IAutoMovieResult } from "../../../errors/IAutoMovieResult";
import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMoviePerformanceMode } from "../../../physics/IAutoMoviePerformanceMode";
import type { IAutoMovieComposition } from "../../schedule/IAutoMovieComposition";
import type { IAutoMovieMotionHumanTether } from "../templates/interaction/IAutoMovieMotionHumanTether";
import type { IAutoMovieMotionHumanBallPlay } from "../templates/performance/IAutoMovieMotionHumanBallPlay";
import type { IAutoMovieMotionHumanContinuation } from "./IAutoMovieMotionHumanContinuation";
import type { IAutoMovieMotionHumanPerformance } from "./IAutoMovieMotionHumanPerformance";
import type { IAutoMovieMotionHumanPlaybackAttachment } from "./IAutoMovieMotionHumanPlaybackAttachment";
import type { IAutoMovieMotionHumanSimulationWindow } from "./IAutoMovieMotionHumanSimulationWindow";

/**
 * A whole film the compiler prepared once from a performance's input.
 *
 * Every member reads prepared rows at film seconds, in any order, and plans or
 * solves nothing. Readers bound twice for one subject are the same reader.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanPlayback
  extends Required<IAutoMovieMotionHumanPerformance.IView> {
  /** Requirements the film could not realize, in film-time order. */
  readonly errors: readonly IAutoMovieMotionError[];

  /** Realized actions whose input or result warrants review, in film order. */
  readonly warnings: readonly IAutoMovieMotionError[];

  /**
   * The intervals during which one bone carries a prop. A flight or a prop on
   * its own root path has none.
   *
   * @param subject The prop.
   * @returns Non-overlapping intervals in film order.
   */
  propAttachments(
    subject: string,
  ): readonly IAutoMovieMotionHumanPlaybackAttachment[];

  /**
   * A line between props at a film second.
   *
   * @param subject The prop the line runs from.
   * @param id The line's id on that prop.
   * @returns The line's reader, or the findings that prevented its binding.
   */
  tether(
    subject: string,
    id: string,
  ): IAutoMovieResult<(t: number) => IAutoMovieMotionHumanTether.ISpan, IAutoMovieMotionError, null>;

  /**
   * One ball's hand holds, launches and flight contacts in film order.
   *
   * @param subject The ball.
   * @returns The play; no events for a ball never held or launched.
   */
  play(subject: string): IAutoMovieMotionHumanBallPlay;

  /**
   * The particles of a named opening on indexed cloth.
   *
   * @param subject The soft prop.
   * @param name The rim's name on the prop's indexed domain.
   * @returns The reader of world positions in cyclic material order from its
   *   marker, or the findings for an unavailable opening.
   */
  softRim(
    subject: string,
    name: string,
  ): IAutoMovieResult<
    (t: number) => IAutoMovieVector3[],
    IAutoMovieMotionError,
    ((t: number) => IAutoMovieVector3[]) | null
  >;

  /**
   * Bake a window of the film through the physics engine once.
   *
   * @param window The window.
   * @param mode The physical policy of the window's bodies.
   * @returns This film with the window laid over it, or this film unchanged and
   *   the refused constraint.
   */
  simulate(
    window: IAutoMovieMotionHumanSimulationWindow,
    mode: IAutoMoviePerformanceMode,
  ): Promise<
    IAutoMovieResult<IAutoMovieMotionHumanPlayback, IAutoMovieMotionError | IAutoMoviePhysicalCoupledTargetError | IAutoMoviePhysicalSimulationError>
  >;

  /**
   * Replace what follows the film's leading action groups, keeping the prepared
   * motion before the join.
   *
   * @param sourceTime A film second strictly before the join.
   * @param retainedParts Number of complete outer sequence groups kept.
   * @param suffix The replacement composition.
   * @returns This film, the film of the replacement and the join's second, or
   *   the findings with this film.
   */
  continue(
    sourceTime: number,
    retainedParts: number,
    suffix: IAutoMovieComposition,
  ): IAutoMovieMotionHumanContinuation.Outcome;
}
