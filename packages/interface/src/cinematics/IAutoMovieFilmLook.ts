import type { IAutoMovieFilmOptics } from "./IAutoMovieFilmOptics";

/**
 * A colourist's look as tables: the picture values another program computed
 * over a lattice of input colours.
 *
 * The input of each channel is first placed within [0, 1] by `input`, then read
 * through `curves` when there are any, then through `lattice` when there is
 * one. The result is the sRGB encoded picture value. A value between two
 * entries is interpolated: linearly in `curves` and over the tetrahedron that
 * holds the colour in `lattice`.
 *
 * `AutoMovieIngestCubeLook` of `@automovie/exchange` reads one from the text of
 * a `.cube` file.
 */
export interface IAutoMovieFilmLook {
  /**
   * What the tables are indexed by.
   *
   * `"picture"` indexes them by the encoded picture the tone curve gave, so the
   * look changes a finished picture. A range of stops indexes them by the
   * logarithm of the light after exposure, white balance and glare, so the look
   * takes the place of the tone curve and `toneMapping` is not applied.
   */
  readonly input: "picture" | IAutoMovieFilmLook.IStops;

  /** One table for each channel, read by that channel alone. */
  readonly curves?: IAutoMovieFilmLook.ITable;

  /**
   * One table for the three channels together, `size` entries along each, with
   * red varying fastest and blue slowest.
   */
  readonly lattice?: IAutoMovieFilmLook.ITable;
}

/** The range and the tables of a look. */
export namespace IAutoMovieFilmLook {
  /**
   * A range of light in stops from display white: 0 is the light that reaches
   * display white without a tone curve, and one more is twice that light. Light
   * outside the range takes the nearest end.
   */
  export interface IStops {
    /** The stop that reads the first entry, below `maximum`. */
    readonly minimum: number;

    /** The stop that reads the last entry. */
    readonly maximum: number;
  }

  /** A table of colours over an evenly divided range of its input. */
  export interface ITable {
    /**
     * Entries along one channel.
     *
     * @type int64
     * @minimum 2
     * @maximum 65536
     */
    readonly size: number;

    /** Input of the first entry in each channel. Absent is 0. */
    readonly minimum?: IAutoMovieFilmOptics.IChannels;

    /** Input of the last entry in each channel, above `minimum`. Absent is 1. */
    readonly maximum?: IAutoMovieFilmOptics.IChannels;

    /**
     * Red, green and blue of each entry in turn: `3 × size` numbers in
     * `curves`, `3 × size³` in `lattice`.
     */
    readonly values: readonly number[];
  }
}
