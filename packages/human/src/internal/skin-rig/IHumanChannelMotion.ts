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

  /**
   * What the channel does to the joint at weights between none and the full one, rising, for a
   * channel that does not go there in a straight line. It goes in a straight line between them.
   */
  way?: readonly IHumanChannelMotion.IStage[];

  /** The channel before which this motion gives way: its weight takes as great a share of the motion away. */
  yields?: string;
}
export namespace IHumanChannelMotion {
  /** The joint at one weight of the channel. */
  export interface IStage extends Pick<
    IHumanChannelMotion,
    "flexion" | "abduction" | "twist" | "translation"
  > {
    /** The weight, between 0 and 1 and neither of them. */
    at: number;
  }
}
