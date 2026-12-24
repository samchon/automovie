/** One coded sample. */
export interface IMp4Sample {
  /** Decode time in media ticks. */
  decodeTime: number;

  /** Composition time in media ticks: when the picture belongs in the media. */
  compositionTime: number;

  /** First byte in the file. */
  offset: number;

  /** Number of bytes. */
  size: number;

  /** Whether decoding can start here. */
  sync: boolean;
}
