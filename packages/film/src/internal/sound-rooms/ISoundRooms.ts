import type {
  IAutoMovieProductionAcousticResponse,
  IAutoMovieProductionSoundEvent,
  IAutoMovieVector3,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import type { IRoomEchoes } from "../early-reflections/IRoomEchoes";

/** The rooms of one mix and what sounds in each. */
export interface ISoundRooms {
  /**
   * Id of the room an event sounds in: explicit `event.sound.room` override,
   * else spatial containment via prepared Geometry room bounds/faces when
   * eligible rooms are enclosed, else the first matching room by frame/shot.
   */
  locate(event: IAutoMovieProductionSoundEvent): string | null;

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
   * the later ones alone. A null sender checks the room of a trimmed event or
   * of a cue of no gain without scheduling any sound.
   *
   * @returns Whether `add` is called once, during `mix`. It is not where the sound
   *   has no room, or one that is unknown or faulty.
   */
  send(id: string | null | undefined, path: string, referenceMeters: number,
    add: ISoundRooms.IAdd | null, echoed?: number): boolean;

  /**
   * Let a sound reverberate as a response of the listener's room without a finding
   * says. `add` is called once, during `mix`, and writes the sound as it is heard
   * directly for a gain of one.
   */
  respond(
    response: IAutoMovieProductionAcousticResponse.IAvailable,
    add: ISoundRooms.IAdd,
  ): void;

  /** Add the reverberation of every room to a mix of the same length. */
  mix(pcm: Float32Array<ArrayBufferLike>, work?: IAutoMovieWorkObserver): void;
}

/** Members of the rooms of a mix. */
export namespace ISoundRooms {
  /** Add one sound to the samples that reverberate together. */
  export type IAdd = (bus: Float32Array<ArrayBufferLike>, gain: number) => void;
}
