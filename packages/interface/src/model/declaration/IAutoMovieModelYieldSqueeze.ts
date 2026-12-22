/**
 * A filled part that sinks where it is pressed, such as a seat cushion, a
 * mattress or a bean bag.
 *
 * State what an indentation test measures (ISO 2439, ASTM D3574): a flat
 * indenter pressed into the part, and how deep it stands at each load.
 */
export interface IAutoMovieModelYieldSqueeze {
  /** The variant's tag. */
  readonly type: "squeeze";

  /**
   * Area of the indenter the loads were measured with, square metres.
   *
   * @exclusiveMinimum 0
   */
  readonly area: number;

  /**
   * The measured loads, each deeper than the one before.
   *
   * @minItems 1
   */
  readonly readings: readonly IAutoMovieModelYieldSqueeze.IReading[];

  /**
   * The depth no load passes, metres from the unloaded surface: the filling is
   * packed solid. At least the depth of the last reading.
   *
   * @exclusiveMinimum 0
   */
  readonly greatest: number;

  /** The publication or test, and what it measured. */
  readonly source: string;
}

export namespace IAutoMovieModelYieldSqueeze {
  /** One load and the depth the indenter stands at under it. */
  export interface IReading {
    /**
     * Newtons on the indenter. No reading carries less than the one before.
     *
     * @exclusiveMinimum 0
     */
    readonly load: number;

    /**
     * Metres from the unloaded surface.
     *
     * @exclusiveMinimum 0
     */
    readonly depth: number;
  }
}
