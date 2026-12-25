import type { IAutoMovieRigMass } from "./IAutoMovieRigMass";

/**
 * What a link holds in one room, such as the drink in a mug, the grain in a hopper or the
 * fuel in a tank, with its mass over the share of the room that is full.
 *
 * The share is that at rest and what the channels add to it, held within 0 and 1. The mass
 * of the link counts the contents as full as they are while the channels rest.
 */
export interface IAutoMovieRigContents {
  /** Share of the room that is full while its channels are at 0. */
  readonly share: number;

  /** The channels that fill and empty it. */
  readonly channels: readonly IAutoMovieRigContents.IChannel[];

  /**
   * The contents at some shares, rising. Between two of them they are the mixture of
   * both, and beyond the first and the last they stay as they are there.
   *
   * @minItems 1
   */
  readonly rows: readonly IAutoMovieRigContents.IRow[];
}
export namespace IAutoMovieRigContents {
  /** One channel that adds to the share. */
  export interface IChannel {
    /** Id of the channel. */
    readonly id: string;

    /** Share for a unit of the channel. */
    readonly factor: number;
  }

  /** The contents at one share. */
  export interface IRow {
    /**
     * Share of the room that is full.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly share: number;

    /** Their mass in link axes. */
    readonly mass: IAutoMovieRigMass;
  }
}
