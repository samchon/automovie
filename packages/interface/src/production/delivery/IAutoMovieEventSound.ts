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
}
