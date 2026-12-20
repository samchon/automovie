import type { IAutoMovieSequence } from "../cinematics/IAutoMovieSequence";

/**
 * An authored sequence with the editor's rationale.
 *
 * Playback depends on the sequence and the requirements of each play.
 * The compiler ignores these notes.
 */
export interface IAutoMovieEditPlan extends IAutoMovieSequence {
  /** Why the trims and transitions serve the film's rhythm. */
  readonly pacing: string;
  /** How each outgoing state connects to the next opening state. */
  readonly continuity: string;
}
