import type { IAutoMovieFilmTimelineSegmentCut } from "./IAutoMovieFilmTimelineSegmentCut";
import type { IAutoMovieFilmTimelineSegmentTimedTransition } from "./IAutoMovieFilmTimelineSegmentTimedTransition";

/** One half-open frame-normalized video segment in the canonical film timeline. */
export interface IAutoMovieFilmTimelineSegment {
  /** Current compiled shot id. */
  shot: string;

  /** Inclusive source frame. */
  sourceInFrame: number;

  /** Exclusive source frame. */
  sourceOutFrame: number;

  /** Film-global inclusive start frame. */
  startFrame: number;

  /** Film-global exclusive end frame. */
  endFrame: number;

  /** Available incoming handle frames. */
  headHandleFrames: number;

  /** Available outgoing handle frames. */
  tailHandleFrames: number;

  /** Normalized incoming transition. */
  transitionIn: IAutoMovieFilmTimelineSegment.ITransition;

  /** Normalized outgoing transition. */
  transitionOut: IAutoMovieFilmTimelineSegment.ITransition;
}

/** Boundaries between film timeline segments. */
export namespace IAutoMovieFilmTimelineSegment {
  /** A segment boundary: a hard cut or a timed transition. */
  export type ITransition =
    | IAutoMovieFilmTimelineSegmentCut
    | IAutoMovieFilmTimelineSegmentTimedTransition;
}
