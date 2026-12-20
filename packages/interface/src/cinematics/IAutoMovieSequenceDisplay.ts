import type { IAutoMovieNamedId } from "../core/IAutoMovieNamedId";

/**
 * Contiguous playback list with visible trims including handles. A gap
 * requires the full production reader. Repeated shots retain list order.
 */
export interface IAutoMovieSequenceDisplay extends IAutoMovieNamedId {
  fps: number;
  shots: IAutoMovieSequenceDisplay.IEntry[];
}

export namespace IAutoMovieSequenceDisplay {
  export interface IEntry {
    shot: string;
    /** Null selects the full shot in shot seconds. */
    trim: { start: number; duration: number } | null;
    /** Source seconds per playback second, omitted for natural speed. */
    playbackRate?: number;
    /** Overlap with the preceding shot in playback seconds. */
    transition: { kind: "crossDissolve" | "fade"; duration: number } | null;
  }
}
