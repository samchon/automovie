/** One edit on the presentation clock. */
export interface IMp4PresentationSegment {
  /** Presentation time at its start. */
  start: bigint;

  /** Presented length. */
  duration: bigint;

  /** Media time at its start, or `null` when it presents nothing. */
  mediaTime: bigint | null;

  /** Media seconds per presented second; 0 holds one picture. */
  rate: number;
}
