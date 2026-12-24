import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelFigures,
} from "@automovie/interface";

/** States a family's finite measurement bands with their units and sources. */
export namespace AutoMovieArchetypeBand {
  /**
   * State an inclusive band of finite measurements.
   *
   * @param unit Unit shared by both endpoints.
   * @param minimum Lower endpoint in `unit`.
   * @param maximum Upper endpoint in `unit`. Equal endpoints fix a value.
   * @param source Reference or measurement supporting the interval.
   * @returns The band record, ready for an applicable dimension.
   */
  export function of(
    unit: AutoMovieModelUnit,
    minimum: number,
    maximum: number,
    source: string,
  ): IAutoMovieModelBand {
    return { minimum, maximum, unit, source };
  }

  /**
   * State a band measured in metres.
   *
   * @param minimum Lower endpoint in metres.
   * @param maximum Upper endpoint in metres.
   * @param source Reference or measurement supporting the interval.
   * @returns The corresponding metre band.
   */
  export function metres(
    minimum: number,
    maximum: number,
    source: string,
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
   * @param source Reference or measurement supporting the interval.
   * @param fixed An end the source states itself, in metres, in place of the
   *   one the figures give.
   * @returns The unprocessed observations.
   */
  export function across<Dimension extends string>(
    rows: IAutoMovieModelFigures<Dimension>["rows"],
    dimension: Dimension,
    source: string,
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
