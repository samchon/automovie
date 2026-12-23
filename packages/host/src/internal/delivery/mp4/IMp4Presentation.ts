/**
 * What a track's edit list presents.
 *
 * Movie and media ticks are both whole counts of `scale`, so every time below
 * is exact.
 */
export interface IMp4Presentation {
  /** Ticks per second of every time below. */
  scale: bigint;

  /** The presented length: every segment, silent and empty ones included. */
  duration: bigint;

  /** The part of `duration` that shows or sounds media. */
  media: bigint;

  /** Media time skipped before the first presented sample. */
  priming: bigint;

  /** The edits in order, each where the one before it ends. */
  segments: IMp4Presentation.ISegment[];
}
export namespace IMp4Presentation {
  /** One edit on the presentation clock. */
  export interface ISegment {
    /** Presentation time at its start. */
    start: bigint;

    /** Presented length. */
    duration: bigint;

    /** Media time at its start, or `null` when it presents nothing. */
    mediaTime: bigint | null;

    /** Media seconds per presented second; 0 holds one picture. */
    rate: number;
  }
}
