import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IRoomEchoes } from "../early-reflections/IRoomEchoes";

/** The rooms of one mix and what sounds in each. */
export interface ISoundRooms {
  /**
   * The first echoes of a sound in a room, or null where the room is unknown or
   * faulty, declares no face, or no echo reaches the listener.
   */
  echoes(
    id: string | null,
    source: IAutoMovieVector3,
    listener: IAutoMovieVector3,
  ): IRoomEchoes | null;

  /**
   * Let a sound reverberate in a room. `referenceMeters` is the distance at which
   * its direct sound has the level that `add` writes for a gain of one. After
   * `echoed` faces, whose echoes are heard on their own, the reverberation holds
   * the later ones alone.
   */
  send(id: string | null | undefined, path: string, referenceMeters: number,
    add: (bus: Float32Array<ArrayBufferLike>, gain: number) => void, echoed?: number): void;

  /** Add the reverberation of every room to a mix of the same length. */
  mix(pcm: Float32Array<ArrayBufferLike>): void;
}
