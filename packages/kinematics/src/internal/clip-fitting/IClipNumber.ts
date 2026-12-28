import type { IAutoMovieTrack } from "@automovie/interface";

/** One number of a track that a channel of the rig follows. */
export interface IClipNumber {
  /** The track. */
  readonly track: IAutoMovieTrack;

  /** Numbers of one key. */
  readonly width: number;

  /** Which of them. */
  readonly component: number;

  /** Shortest arcs which approach a key through its opposite quaternion. */
  readonly inverted?: ReadonlySet<number>;

  /** Greatest error, in the unit of the track. */
  readonly error: number;
}
