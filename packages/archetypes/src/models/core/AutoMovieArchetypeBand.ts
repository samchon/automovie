import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelFigures,
  IAutoMovieModelSource,
  IAutoMovieModelValue,
} from "@automovie/interface";

/** States a family's published ranges and single sizes with their units and sources. */
export namespace AutoMovieArchetypeBand {
  /**
   * State an inclusive band of finite measurements.
   *
   * @param unit Unit shared by both endpoints.
   * @param minimum Lower endpoint in `unit`.
   * @param maximum Upper endpoint in `unit`.
   * @param source Where the range was read, or why it is a fair estimate.
   * @returns The band record, ready for an applicable dimension.
   */
  export function of(
    unit: AutoMovieModelUnit,
    minimum: number,
    maximum: number,
    source: string | IAutoMovieModelSource,
  ): IAutoMovieModelBand {
    return { minimum, maximum, unit, source };
  }

  /**
   * State the one published size of a preset, which holds where the author states
   * none.
   *
   * @param unit Unit of the size.
   * @param value The size in `unit`.
   * @param source Where the size was read, or why it is a fair estimate.
   * @returns The size, ready for an applicable dimension.
   */
  export function value(
    unit: AutoMovieModelUnit,
    value: number,
    source: IAutoMovieModelSource,
  ): IAutoMovieModelValue {
    return { value, unit, source };
  }

  /**
   * State a band measured in metres.
   *
   * @param minimum Lower endpoint in metres.
   * @param maximum Upper endpoint in metres.
   * @param source Where the range was read, or why it is a fair estimate.
   * @returns The corresponding metre band.
   */
  export function metres(
    minimum: number,
    maximum: number,
    source: string | IAutoMovieModelSource,
  ): IAutoMovieModelBand {
    return of("m", minimum, maximum, source);
  }

  /**
   * State a metre band by the read figures it spans: the records that give none
   * borrow the least and the most of those that do. The compiler verifies the observations.
   *
   * @param rows The read records, each holding the figure under `dimension` or
   *   not.
   * @param dimension The figure the band spans.
   * @param source Where the range was read, or why it is a fair estimate.
   * @param fixed An end the source states itself, in metres, in place of the
   *   one the figures give.
   * @returns The unprocessed observations.
   */
  export function across<Dimension extends string>(
    rows: IAutoMovieModelFigures<Dimension>["rows"],
    dimension: Dimension,
    source: string | IAutoMovieModelSource,
    fixed: Pick<IAutoMovieModelFigures<Dimension>, "least" | "most"> = {},
  ): IAutoMovieModelFigures<Dimension> {
    return {
      rows,
      dimension,
      unit: "m",
      source,
      ...fixed,
    };
  }
}
