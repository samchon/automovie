import type { IAutoMovieMeasureLipSyncLag } from "../../production/scene/IAutoMovieMeasureLipSyncLag";
import type { IAutoMovieDialogueLipSyncUnmeasured } from "./IAutoMovieDialogueLipSyncUnmeasured";

/**
 * The lip-sync entry of one adopted line and one actor that speaks it, in the
 * render report.
 *
 * A phoneme-driven line whose bound actor the subject moved with visemes is
 * measured by the engine's `measureLipSyncLag`. It compares the line with the
 * mouth the subject read on each drawn frame. The entry carries the lag,
 * correlation and verdict, and a failed verdict blocks publication. Three kinds
 * are listed as unmeasured and do not block. `envelope-jaw` is a line without
 * phoneme chunks, or an actor moved only by the jaw or by channels of its own
 * body; its mouth follows the line with zero lag. `speaker-not-bound` is a line whose speaker
 * binds to no actor, so no mouth moves. `mouth-not-drawn` is a bound
 * line whose actor's mouth the subject never read.
 *
 * @todo Waits for the engine to tie any declared channel to a sound. Then that
 *   channel replaces the mouth here.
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
    /** The bound actor whose drawn mouth was measured. */
    actor: string;
    /** The line was measured. */
    status: "measured";
  }
}
