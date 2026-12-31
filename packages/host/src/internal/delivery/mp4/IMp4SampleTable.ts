import type { IMp4Sample } from "./IMp4Sample";

/**
 * A track's samples. The table keeps the file's own runs, so walking it
 * computes each sample when it is asked for.
 */
export interface IMp4SampleTable extends Iterable<IMp4Sample> {
  /** Number of samples. */
  count: number;

  /** Media ticks from the first sample's start to the last one's end. */
  duration: number;

  /** The duration every sample shares, or `null` when they differ. */
  delta: number | null;

  /** Earliest and latest sample starts in decode and presentation order. */
  readonly timing: {
    firstDts: number;
    lastDts: number;
    firstCts: number;
    lastCts: number;
  };
}
