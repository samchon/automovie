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
  transitionIn: IAutoMovieFilmTimelineSegment.Transition;

  /** Normalized outgoing transition. */
  transitionOut: IAutoMovieFilmTimelineSegment.Transition;
}

export namespace IAutoMovieFilmTimelineSegment {
  /** A segment boundary: a hard cut or a timed transition. */
  export type Transition = ICut | ITimedTransition;

  /** A hard cut with no duration. */
  export interface ICut {
    /** Zero-duration boundary. */
    kind: "cut";
  }

  /** A dissolve or fade with an admitted length in production frames. */
  export interface ITimedTransition {
    /** Overlap or in-segment fade, respectively. */
    kind: "dissolve" | "fade";

    /** Admitted transition length in production frames. */
    durationFrames: number;
  }
}
