import type { IAutoMovieCompilerLocated } from "../../compiler/IAutoMovieCompilerLocated";
import type { IAutoMovieMotionError } from "../../errors/IAutoMovieMotionError";
import type { IAutoMovieResult } from "../../errors/IAutoMovieResult";
import type { IAutoMovieMotionAgendaPlan } from "../schedule/IAutoMovieMotionAgendaPlan";
import type { IAutoMovieMotionOccurrence } from "./IAutoMovieMotionOccurrence";

/**
 * The requested plan of one `agenda` command.
 *
 * @todo Waits for the engine's one evaluator with typed inputs, outputs and
 *   declared dependencies. Then ordinary channels of that evaluator replace
 *   this type.
 */
export interface IAutoMovieMotionAgendaOutput {
  /** The result category. */
  readonly type: "agenda";

  /** Authored use that requested this result. */
  readonly occurrence: IAutoMovieMotionOccurrence;

  /** The planned jobs and walks, or the refusals of the agenda and its routes. */
  readonly value: IAutoMovieResult<
    IAutoMovieMotionAgendaPlan,
    IAutoMovieCompilerLocated<IAutoMovieMotionError>,
    null
  >;
}
