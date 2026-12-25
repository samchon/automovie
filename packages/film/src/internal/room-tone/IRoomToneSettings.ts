/** Fixed settings of room-tone generation. */
export interface IRoomToneSettings {
  /** Octave band centres in Hz. */
  bandsHz: readonly number[];

  /** Crossfade and free-edge fade length, in seconds. */
  crossfadeSeconds: number;

  /** Length of the noise before it repeats, in seconds. */
  loopSeconds: number;
}
