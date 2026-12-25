import type { IAutoMovieMeasureLipSyncLag } from "../../production/scene/IAutoMovieMeasureLipSyncLag";
import type { IAutoMovieDialogueLipSyncUnmeasured } from "./IAutoMovieDialogueLipSyncUnmeasured";

/**
 * The lip-sync entry of one adopted line and one actor that speaks it, in the
 * render report.
 *
 * The loudness of the line on each drawn frame is compared with how far the actor's body
 * stands in the sound that its binding names. The entry carries the lag, correlation and
 * verdict, and a failed verdict blocks publication. An unmeasured entry does not block.
 */
export type IAutoMovieDialogueLipSync =
  | (IAutoMovieDialogueLipSync.IMeasuredLine &
      IAutoMovieMeasureLipSyncLag.IResult)
  | IAutoMovieDialogueLipSyncUnmeasured;

/** Measured lines of a dialogue lip-sync report. */
export namespace IAutoMovieDialogueLipSync {
  /**
   * The identity of a measured line, joined with its lag measurement in the
   * report entry.
   */
  export interface IMeasuredLine {
    /** Line id. */
    line: string;
    /** The bound actor whose drawn body was measured. */
    actor: string;
    /** The line was measured. */
    status: "measured";
  }
}
