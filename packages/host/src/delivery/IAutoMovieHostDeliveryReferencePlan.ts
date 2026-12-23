/** The files an encode reads, whose length and rate are the film's own. */
export interface IAutoMovieHostDeliveryReferencePlan {
  /** The drawn pictures: an image file, or an FFmpeg pattern of numbered ones. */
  picture: string;

  /**
   * The soundtrack, or null for a silent film.
   *
   * @todo Several sounds, each with its role, need a plan that
   *   `AutoMovieRenderVideo.renderDrawnVideo` in `render` returns with a type of
   *   `interface`; its list then replaces this one file, and the audit compares
   *   stream by stream.
   */
  soundtrack: string | null;

  /**
   * The rate and the number of channels the encoder converted the soundtrack
   * to. Omit it to measure the soundtrack in its own format.
   */
  soundFormat?: {
    readonly sampleRate: number;
    readonly channels: number;
  };
}
