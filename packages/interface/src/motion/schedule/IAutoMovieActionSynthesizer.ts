import type { IAutoMovieActionCall } from "../../harness/IAutoMovieActionCall";
import type { IAutoMovieBeatEndState } from "../../harness/IAutoMovieBeatEndState";
import type { IAutoMovieMotion } from "./IAutoMovieMotion";

/**
 * The injected content callback that returns one local-time motion cycle for an
 * action and actor, or null when unsupported. Optional verified previous beat
 * state lets the implementation resume authored simulation facts. A thrown
 * synthesis error propagates to the caller.
 *
 * @todo Waits for the engine to report the begin, end and impact of any
 *   constraint. Then a declaration with its arguments, or a schedule over
 *   resources, replaces this type.
 */
export type IAutoMovieActionSynthesizer = (
  action: IAutoMovieActionCall,
  actor: string,
  /**
   * Prior verified beat state; custom synthesizers may resume its simulation
   * facts.
   */
  previous?: IAutoMovieBeatEndState | null,
) => IAutoMovieMotion | null;
