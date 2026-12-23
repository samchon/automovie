/**
 * What a struck body sounds as, by the modes of its own shape, from a recording
 * or a calculation of the vibrating body.
 *
 * A strike rings every mode at once. The modes belong to the body at the size at
 * which it is drawn, so the production mixer reads no size and no substance
 * beside them.
 */
export interface IAutoMovieAcousticModes {
  /** Discriminator. */
  readonly type: "modes";

  /**
   * The modes that a strike at the struck place rings.
   *
   * @minItems 1
   */
  readonly modes: readonly IAutoMovieAcousticModes.IMode[];

  /**
   * How long a strike of about 1 m/s touches the body, in seconds. The longest
   * contact of the participants counts, unless the event declares its own
   * `strike`.
   *
   * @exclusiveMinimum 0
   */
  readonly contactSeconds: number;
}
export namespace IAutoMovieAcousticModes {
  /** One vibration of the body, a sine that fades. */
  export interface IMode {
    /**
     * Frequency in hertz. A mode at or above half the sample rate of the mix is
     * silent.
     *
     * @exclusiveMinimum 0
     */
    readonly hz: number;

    /**
     * Time in seconds in which it fades to 37 % (1/e) of its amplitude.
     *
     * @exclusiveMinimum 0
     */
    readonly decaySeconds: number;

    /**
     * Amplitude against the other modes. The gains of a body as loud as one of
     * the named classes add up to one.
     *
     * @minimum 0
     */
    readonly gain: number;
  }
}
