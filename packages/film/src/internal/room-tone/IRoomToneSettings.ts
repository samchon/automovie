/** Fixed settings of room-tone generation. */
export interface IRoomToneSettings {
  /** Octave band centres in Hz. */
  bandsHz: readonly number[];

  /** Crossfade and free-edge fade length, in seconds. */
  crossfadeSeconds: number;

  /** Filter warm-up before a bed's first sample, in seconds. */
  warmUpSeconds: number;
}
