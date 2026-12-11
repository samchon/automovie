import { refuseGeometry } from "../../geometry-result/refuseGeometry";
import type {
  IAutoMovieLoftViewRead,
  IAutoMovieLoftViewSource,
  IAutoMovieViewOutline,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { CapReading } from "./CapReading";
import { SPLIT } from "./SPLIT";
import { blend } from "./blend";
import { cap } from "./cap";
import { chained } from "./chained";
import { fault } from "./fault";
import { structure } from "./structure";
import { value } from "./value";

/**
 * Read a view source's station values.
 *
 * Refuses a broken source with its fault.
 */
export function values(
  source: IAutoMovieLoftViewSource.ISource,
  station: number,
): IAutoMovieResult<IAutoMovieLoftViewRead.IValues, IAutoMovieGeometryError, null> {
  try {
    structure(source);
    const extents: number[] = source.extents.map(
      (outline: IAutoMovieViewOutline.IOutline, q: number): number =>
        value(outline, station, `extent ${q}`) * (q < 2 ? 1 : -1),
    );
    let shoulders: number[];
    if (source.fullness.kind === "top")
      shoulders = source.fullness.shoulders.map(
        (outline: IAutoMovieViewOutline.IOutline, q: number): number =>
          value(outline, station, `top shoulder ${q}`),
      );
    else {
      const owner: number = value(source.fullness.owner, station, "shoulder");
      shoulders =
        source.fullness.departures === null
          ? [owner, owner, owner, owner]
          : source.fullness.departures.map(
              (outline: IAutoMovieViewOutline.IOutline, q: number): number =>
                owner + value(outline, station, `departure ${q}`),
            );
    }
    const w: CapReading = cap(source.caps, station);
    if (w.active && !chained(source))
      shoulders = shoulders.map((r: number): number => blend(r, w));
    const out: IAutoMovieLoftViewRead.IValues = { extents, shoulders };
    if (source.fullness.kind === "top" && source.fullness.touch !== null)
      out.touch = source.fullness.touch.map(
        (outline: IAutoMovieViewOutline.IOutline, q: number): number =>
          value(outline, station, `touch ${q}`),
      );
    if (source.fullness.kind === "top" && source.fullness.splits !== null)
      out.splits = source.fullness.splits.map(
        (
          split: readonly IAutoMovieViewOutline.IOutline[],
          q: number,
        ): number[] =>
          split.map(
            (outline: IAutoMovieViewOutline.IOutline, k: number): number =>
              value(outline, station, `split ${q} ${SPLIT[k]}`),
          ),
      );
    if (source.fullness.kind === "top" && source.fullness.pieces !== null)
      out.pieces = source.fullness.pieces.map(
        (
          list: readonly (readonly IAutoMovieViewOutline.IOutline[])[],
          q: number,
        ): number[][] =>
          list.map(
            (
              split: readonly IAutoMovieViewOutline.IOutline[],
              j: number,
            ): number[] =>
              split.map(
                (
                  outline: IAutoMovieViewOutline.IOutline,
                  k: number,
                ): number =>
                  value(
                    outline,
                    station,
                    `quarter ${q} point ${j} ${SPLIT[k]}`,
                  ),
              ),
          ),
      );
    return { success: true, value: out };
  } catch (error: unknown) {
    return refuseGeometry("measurement", fault(station, error));
  }
}
