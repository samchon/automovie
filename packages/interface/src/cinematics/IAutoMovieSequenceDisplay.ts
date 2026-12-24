import type { IAutoMovieProductionFrameRate } from "../production";
import type { IAutoMovieSequenceClipKey } from "./IAutoMovieSequenceClipKey";
import type { IAutoMovieSequenceDisplayGap } from "./IAutoMovieSequenceDisplayGap";
import type { IAutoMovieSequenceDisplayPlay } from "./IAutoMovieSequenceDisplayPlay";
import type { IAutoMovieTransition } from "./IAutoMovieTransition";

/**
 * Resolved edit shared by playback and exchange, independent of rendered frames.
 *
 * @todo Waits for the compiler to publish a compiled scene and a compiled edit
 *   in the form that the drawing and the exchange read. Then that published
 *   form replaces this type.
 */
export interface IAutoMovieSequenceDisplay {
  readonly id: string;
  readonly name: string | null;
  readonly rate: IAutoMovieProductionFrameRate;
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
  export interface ILayer {
    readonly id: string;
    /** Clips in playback order that do not overlap. */
    readonly clips: readonly IAutoMovieSequenceDisplay.IClip[];
  }

  /** A play above the entries, with the part of the picture that it covers. */
  export interface IClip extends IAutoMovieSequenceDisplayPlay {
    /** Coverage over the clip, as declared. Omitted, it covers all under it. */
    readonly weights?: readonly IAutoMovieSequenceClipKey[];
  }

  export interface ISpan {
    readonly entryId: string;
    /** Central production span in seconds, excluding handles. */
    readonly start: number;
    readonly end: number;
    /** Active interval including the transition handles. */
    readonly activeStart: number;
    readonly activeEnd: number;
  }

  export interface IPlay {
    readonly shotId: string;
    /**
     * Source seconds per production second.
     *
     * @exclusiveMinimum 0
     */
    readonly playbackRate: number;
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
