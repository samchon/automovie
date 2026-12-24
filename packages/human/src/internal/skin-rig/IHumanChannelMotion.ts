import type { IAutoMovieVector3 } from "@automovie/interface";

/** What a channel of the face does to one joint at full weight. The motions of several add up. */
export interface IHumanChannelMotion {
  /** The channel. */
  channel: string;

  /** The bone or helper that it moves. */
  joint: string;

  /** Degrees. */
  flexion: number;

  /** Degrees. */
  abduction: number;

  /** Degrees. */
  twist: number;

  /** Slide of a helper along the axes of its parent, metres. */
  translation?: IAutoMovieVector3;
}
