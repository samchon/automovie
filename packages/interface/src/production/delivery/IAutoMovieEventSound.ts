import type { AutoMovieEventSoundSource } from "./AutoMovieEventSoundSource";

/**
 * How one authored event sounds. Where it happens and what takes part in it
 * come from the event itself.
 *
 * Film's sound lowering copies it to the event of the mix. Each field that is
 * left out keeps the sound of the event's `kind`.
 */
export interface IAutoMovieEventSound {
  /**
   * Distance in metres at which the source is heard at its own level. A nearer
   * listener hears that level too, and a farther one hears it 6 dB lower for
   * each doubling of the distance. It tells how far a sound carries: 100 m away,
   * a bell of 10 m is heard ten times as loud as a click of 1 m.
   *
   * It has priority over the reference of the propagation profile. The
   * profile's law `softened-inverse-square-v1` has no reference and does not
   * read it. Omitted: the profile's reference, and 1 m without a profile.
   *
   * @exclusiveMinimum 0
   */
  readonly referenceMeters?: number;

  /**
   * What is heard: a recording, or a graph of oscillators, noise and filters. The
   * event places it, so it starts at the event's moment, comes from its subjects
   * and fades with their distance, once for each member of a crowd.
   *
   * Omitted: a `contact` sounds from its materials, and every other event has
   * the tone of its `kind`.
   */
  readonly source?: AutoMovieEventSoundSource;

  /**
   * How hard and how long the bodies of a `contact` press on each other. A longer
   * contact sounds duller, because it rings only the modes whose period is not
   * much shorter. Read for a `contact` that declares no `source`.
   *
   * Omitted: a strike of one sample whose level follows the impact speed.
   */
  readonly strike?: IAutoMovieEventSound.IStrike;

  /**
   * Id of the room in the film's `rooms` whose reverberation the event takes, or
   * null for none, as for a recording that already carries its room.
   *
   * Omitted: the room in which the event happens, if the film declares one.
   */
  readonly room?: string | null;
}
export namespace IAutoMovieEventSound {
  /** One push between two bodies, which rises and falls as `1 − cos`. */
  export interface IStrike {
    /**
     * Impulse in newton seconds: the mass of the lighter body times the change of
     * its speed. The sound grows in proportion, and 1 N·s is as loud as an
     * impact at 1 m/s without a `strike`.
     *
     * @minimum 0
     */
    readonly impulse: number;

    /**
     * How long the bodies touch, in seconds.
     *
     * @exclusiveMinimum 0
     */
    readonly seconds: number;
  }
}
