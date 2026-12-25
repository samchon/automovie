import type { IMp4Edit } from "./IMp4Edit";
import type { IMp4SampleEntry } from "./IMp4SampleEntry";
import type { IMp4SampleTable } from "./IMp4SampleTable";

/** One track's headers and sample table. */
export interface IMp4Track {
  /** The track's number in its file. */
  id: number;

  /** The media handler, such as `vide` or `soun`. */
  handler: string;

  /** The ISO 639-2 language code, or `und` when the file names none. */
  language: string;

  /** The name the track's user data gives it, absent when there is none. */
  name?: string;

  /** Media ticks per second. */
  timescale: number;

  /** The media length in media ticks, as the media header states it. */
  mediaDuration: number;

  /** The presented length in movie ticks, as the track header states it. */
  movieDuration: number;

  /** Display width and height as unsigned 16.16 values. */
  display: { width16_16: number; height16_16: number };

  /** The nine stored matrix values. */
  matrix: number[];

  /** The edit list in order, empty when the track has none. */
  edits: IMp4Edit[];

  /** The first sample entry, which describes the coded samples. */
  entry: IMp4SampleEntry;

  /** Where the samples lie and when they play. */
  samples: IMp4SampleTable;
}
