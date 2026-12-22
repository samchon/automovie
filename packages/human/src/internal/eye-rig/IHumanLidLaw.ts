import type { IAutoMovieHelperFollowTerm } from "@automovie/interface";

/**
 * How one eye's lids turn about the globe centre, on the left side: the
 * channels' rows and the shares of the eye's turn the lids follow by.
 */
export interface IHumanLidLaw {
  /** The closing sum, degrees, at which the margins meet over the pupil. */
  contact: number;

  /** Each lid channel's turn of both lids at one. */
  channels: Record<
    "blink" | "wide" | "squint" | "cheek",
    IHumanLidLaw.IChannel
  >;

  /** The terms each lid follows the eye by. */
  follow: Record<"upper" | "lower", IAutoMovieHelperFollowTerm[]>;
}
export namespace IHumanLidLaw {
  /** A channel's turn of both lids at one. */
  export interface IChannel {
    upper: IRow;
    lower: IRow;
  }

  /** A lid's clinical angles at one, degrees. */
  export interface IRow {
    flexion: number;
    abduction: number;
    twist: number;
  }
}
