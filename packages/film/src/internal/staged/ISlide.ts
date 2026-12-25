import type {
  IAutoMovieSoundKey,
  IAutoMovieStagedRelation,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A relation that slides, or one whose speeds could not be read. */
export type ISlide = ISlide.IHeard | ISlide.IUnread;
export namespace ISlide {
  /** What slides fast enough to be heard. */
  export interface IHeard {
    readonly relation: IAutoMovieStagedRelation;

    /** When it is read from, in seconds of the staging. */
    readonly second: number;

    readonly unread: null;

    /** Where it slides fastest, in the world. */
    readonly point: IAutoMovieVector3;

    /** Speed of the slip by seconds since `second`, 0 while it holds or rolls. */
    readonly speeds: readonly IAutoMovieSoundKey[];

    /** How rough it sounds: the mean of what both materials state, or what one of them does. */
    readonly power: number;
  }

  /** A relation that could slide and that nobody can read. */
  export interface IUnread {
    readonly relation: IAutoMovieStagedRelation;
    readonly second: number;

    /** Why the speeds are unknown. */
    readonly unread: string;
  }
}
