import type { IAutoMovieShotDisplay } from "../../cinematics/IAutoMovieShotDisplay";
import type { IAutoMoviePlaybackTimeline } from "./IAutoMoviePlaybackTimeline";

/** Prepared output-clock layout and the supplied-shot identity index it uses. */
export namespace IAutoMoviePreparePlaybackTimeline {
  /**
   * Build a playback layout and the shot index its frame and event consumers
   * share.
   *
   * The trims and overlaps of the sequence already fit their source spans. No
   * package offers this preparation at present. It still refuses empty cuts,
   * duplicate supplied shot ids, missing referenced shots and a first-entry
   * transition. Extra supplied shots are indexed but do not add playback
   * entries.
   */
  export interface IResult {
    /**
     * New mutable playback entries and total runtime in output seconds. Entry
     * starts subtract incoming transition duration from the prior cursor, so
     * transition spans overlap.
     */
    timeline: IAutoMoviePlaybackTimeline;
    /**
     * New index of every supplied shot, including unused shots. Map values are
     * new wrappers but shot references are borrowed; keep shots stable while
     * consuming the prepared layout.
     */
    shotById: ReadonlyMap<string, IResultShotByIdEntry>;
  }

  /** The `shotById` of `IResult`. */
  export interface IResultShotByIdEntry {
    /**
     * Original supplied shot object, not a clone. Its id is the index key and
     * its duration provides the untrimmed playback length.
     */
    shot: IAutoMovieShotDisplay;
    /**
     * Zero-based position in the supplied shots array, retained for diagnostics
     * and event-source provenance; it is not a sequence-entry index.
     */
    index: number;
  }
}
