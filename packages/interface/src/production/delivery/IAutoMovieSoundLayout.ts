/**
 * Where the loudspeakers of a mix stand around its listener. It takes any
 * number of them at any place on the sphere: one, two, a ring of five with a
 * low-frequency channel, or a dome.
 *
 * The listener is the shot's camera, and the angles are the ones that ITU-R
 * BS.2051 uses for its systems.
 */
export interface IAutoMovieSoundLayout {
  /**
   * The loudspeakers in the order of the mix's channels. At least one takes the
   * whole range of frequencies.
   *
   * @minItems 1
   */
  readonly speakers: readonly IAutoMovieSoundLayout.ISpeaker[];
}

/** Members of the layout of loudspeakers. */
export namespace IAutoMovieSoundLayout {
  /** One loudspeaker and its channel. */
  export interface ISpeaker {
    /** Name of the channel, unique in the layout, such as `M+030`. */
    readonly label: string;

    /**
     * Horizontal angle in degrees: 0 straight ahead, positive to the left and
     * negative to the right, 180 or -180 behind.
     *
     * @minimum -180
     * @maximum 180
     */
    readonly azimuthDegrees: number;

    /**
     * Angle above the height of the ears in degrees, negative below it. Omitted:
     * 0.
     *
     * @minimum -90
     * @maximum 90
     */
    readonly elevationDegrees?: number;

    /**
     * Whether the channel carries low-frequency effects alone. No placed sound
     * enters it, and the loudness leaves it out. Omitted: false.
     */
    readonly lowFrequencyEffects?: boolean;
  }
}
