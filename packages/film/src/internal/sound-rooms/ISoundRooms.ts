/** The rooms of one mix and what sounds in each. */
export interface ISoundRooms {
  /**
   * Let a sound reverberate in a room. `referenceMeters` is the distance at which
   * its direct sound has the level that `add` writes for a gain of one.
   */
  send(id: string | null | undefined, path: string, referenceMeters: number,
    add: (bus: Float32Array<ArrayBufferLike>, gain: number) => void): void;

  /** Add the reverberation of every room to a mix of the same length. */
  mix(pcm: Float32Array<ArrayBufferLike>): void;
}
