import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelFigures,
} from "@automovie/interface";
import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { createArchetypeBand } from "../../internal/seeded-parameters/createArchetypeBand";

/** States a family's finite measurement bands with their units and sources. */
export namespace AutoMovieArchetypeBand {
  /**
   * Source label for a typical mass estimate. Pass `true` when recording its
   * provisional band.
   */
  export const TYPICAL_MASS: string =
    "typical product mass, not read at a source";

  /**
   * State an inclusive band of finite measurements.
   *
   * @param unit Unit shared by both endpoints.
   * @param minimum Lower endpoint in `unit`.
   * @param maximum Upper endpoint in `unit`. Equal endpoints fix a value.
   * @param source Reference or measurement supporting the interval.
   * @param provisional Pass `true` to record an estimate or a secondary source.
   *   The marker is omitted otherwise.
   * @returns The band record, ready for an applicable dimension.
   * @throws {Error} If the endpoints are reversed.
   */
  export function of(
    unit: AutoMovieModelUnit,
    minimum: number,
    maximum: number,
    source: string,
    provisional?: boolean,
  ): IAutoMovieModelBand {
    return createArchetypeBand(unit, minimum, maximum, source, provisional);
  }

  /**
   * State a band measured in metres.
   *
   * @param minimum Lower endpoint in metres.
   * @param maximum Upper endpoint in metres.
   * @param source Reference or measurement supporting the interval.
   * @param provisional Pass `true` to mark an estimate or secondary source.
   * @returns The corresponding metre band.
   * @throws {Error} If the endpoints are reversed.
   */
  export function metres(
    minimum: number,
    maximum: number,
    source: string,
    provisional?: boolean,
  ): IAutoMovieModelBand {
    return createArchetypeBand("m", minimum, maximum, source, provisional);
  }

  /**
   * State a metre band by the read figures it spans: the records that give none
   * borrow the least and the most of those that do. The band is provisional.
   *
   * @param rows The read records, each holding the figure under `dimension` or
   *   not.
   * @param dimension The figure the band spans.
   * @param source Reference or measurement supporting the interval.
   * @param fixed An end the source states itself, in metres, in place of the
   *   one the figures give.
   * @returns The corresponding metre band.
   * @throws {Error} If no figure is read, a figure is not finite, or a stated
   *   end leaves a read figure out.
   */
  export function across<Dimension extends string>(
    rows: IAutoMovieModelFigures<Dimension>["rows"],
    dimension: Dimension,
    source: string,
    fixed: Pick<IAutoMovieModelFigures<Dimension>, "least" | "most"> = {},
  ): IAutoMovieModelBand {
    return AutoMovieCoreModelCompiler.band({
      rows,
      dimension,
      unit: "m",
      source,
      ...fixed,
      provisional: true,
    });
  }
}
