import type { IAutoMovieSequence } from "./IAutoMovieSequence";
import type { IAutoMovieSequenceClip } from "./IAutoMovieSequenceClip";
import type { IAutoMovieSequenceDisplayGap } from "./IAutoMovieSequenceDisplayGap";
import type { IAutoMovieSequenceDisplayPlay } from "./IAutoMovieSequenceDisplayPlay";
import type { IAutoMovieSequenceLayer } from "./IAutoMovieSequenceLayer";
import type { IAutoMovieSequenceShot } from "./IAutoMovieSequenceShot";
import type { IAutoMovieTransition } from "./IAutoMovieTransition";

/**
 * The times that follow from a declared sequence, for playback and exchange.
 *
 * Nobody writes one: the film lays it out from {@link IAutoMovieSequence}, whose
 * trims, events, rates and transitions it turns into seconds. A field that is only
 * passed on has the type and the meaning that the declaration gives it.
 */
export interface IAutoMovieSequenceDisplay extends Pick<
  IAutoMovieSequence,
  "id" | "name" | "rate"
> {
  /** Half-open output span in production seconds, starting at zero. */
  readonly duration: number;
  readonly entries: readonly IAutoMovieSequenceDisplay.IEntry[];
  /**
   * Layers above the entries, from the bottom to the top. Absent without any.
   * Positions of clips follow those of the entries, layer by layer.
   */
  readonly layers?: readonly IAutoMovieSequenceDisplay.ILayer[];
}

export namespace IAutoMovieSequenceDisplay {
  /** Entry identity survives repeated shots, gaps and overlapping handles. */
  export type IEntry = IAutoMovieSequenceDisplayPlay | IAutoMovieSequenceDisplayGap;

  /** One level above the entries. */
  export interface ILayer extends Pick<IAutoMovieSequenceLayer, "id"> {
    /** Clips in playback order that do not overlap. */
    readonly clips: readonly IAutoMovieSequenceDisplay.IClip[];
  }

  /** A play above the entries, with the part of the picture that it covers. */
  export interface IClip
    extends
      IAutoMovieSequenceDisplayPlay,
      Pick<IAutoMovieSequenceClip, "weights"> {}

  export interface ISpan {
    readonly entryId: string;
    /** Central production span in seconds, excluding handles. */
    readonly start: number;
    readonly end: number;
    /** Active interval including the transition handles. */
    readonly activeStart: number;
    readonly activeEnd: number;
  }

  export interface IPlay extends Pick<IAutoMovieSequenceShot, "playbackRate"> {
    readonly shotId: string;
    /** Central shot-local seconds before extending either handle. */
    readonly central: IAutoMovieSequenceDisplay.IRange;
    /** Whole visible source including both handles. */
    readonly trim: IAutoMovieSequenceDisplay.IRange;
    /** Active length in production seconds including both handles. */
    readonly played: number;
    /** The outgoing transition, in production seconds. */
    readonly transition: Omit<IAutoMovieTransition, "location"> | null;
  }

  /** Keep the resolved end even when start + duration would round differently. */
  export interface IRange {
    readonly start: number;
    readonly end: number;
    readonly duration: number;
  }
}
