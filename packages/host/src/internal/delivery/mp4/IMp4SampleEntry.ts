/** What a track's samples are coded as. */
export interface IMp4SampleEntry {
  /** The four-character entry type, such as `avc1`, `hvc1` or `mp4a`. */
  type: string;

  /** The coded raster in pixels, for a video track. */
  raster?: { width: number; height: number };

  /** The channel count and rate, for an audio track. */
  sound?: { channels: number; sampleRate: number };

  /**
   * The payload of each box inside the entry, in order: the decoder
   * configuration, whatever its codec, the colour and the pixel aspect.
   */
  boxes: { type: string; data: Buffer }[];
}
