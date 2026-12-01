import type { IAutoMovieMeasureLipSyncLag } from "../production/IAutoMovieMeasureLipSyncLag";
import type { IAutoMovieDialogueLipSyncUnmeasured } from "./IAutoMovieDialogueLipSyncUnmeasured";

/**
 * One adopted line's lip-sync entry in the render report.
 *
 * A phoneme-driven line whose bound actor the drawn subject moved with visemes
 * is measured by engine's `measureLipSyncLag` against the mouth the subject
 * read on each drawn frame, and carries its lag, correlation and verdict; a
 * failed verdict blocks publication. Three kinds are listed as unmeasured and
 * do not block: `envelope-jaw`, a line without phoneme chunks or an actor the
 * subject moved only by the jaw, whose mouth follows the line's own loudness
 * with zero lag by construction; `speaker-not-bound`, a line whose speaker
 * binds to no single actor, so no mouth moves; and `mouth-not-drawn`, a bound
 * line whose actor's mouth the subject never read during the line.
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
