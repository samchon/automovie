import type { IAutoMovieCompilerLocated } from "../../compiler/IAutoMovieCompilerLocated";
import type { IAutoMovieMotionError } from "../../errors/IAutoMovieMotionError";
import type { IAutoMovieResult } from "../../errors/IAutoMovieResult";
import type { IAutoMovieMotionAgendaPlan } from "../schedule/IAutoMovieMotionAgendaPlan";
import type { IAutoMovieMotionOccurrence } from "./IAutoMovieMotionOccurrence";

/** The requested plan of one `agenda` command. */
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
