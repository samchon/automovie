import type { IAutoMovieDecodedScore } from "@automovie/interface";

/** What the events of one track state. */
export interface IMidiTrack {
  /** Tempo changes in the order of the file. */
  readonly tempos: { tick: number; secondsPerQuarter: number }[];

  /** Time signatures in the order of the file. */
  readonly meters: IAutoMovieDecodedScore.IMeter[];

  /** Note-ons and note-offs in the order of the file. */
  readonly keys: IMidiTrack.IKey[];

  /** What was read but not interpreted. */
  readonly unsupported: IAutoMovieDecodedScore.IUnsupported[];
}
export namespace IMidiTrack {
  /** One note-on or note-off at its absolute tick. */
  export interface IKey {
    readonly tick: number;
    readonly on: boolean;
    readonly channel: number;
    readonly pitch: number;
    readonly velocity: number;
  }
}
