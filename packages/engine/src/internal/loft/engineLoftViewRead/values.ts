import type { IAutoMovieLoftViewRead, IAutoMovieLoftViewSource, IAutoMovieResult, IAutoMovieViewOutline } from "@automovie/interface";
import { AutoMovieEngineViewOutlineRead } from "../../../geometry/AutoMovieEngineViewOutlineRead";

import type { CapReading } from "./CapReading";
import { chained } from "./chained";
import { SPLIT } from "./SPLIT";
import { validate } from "./validate";
import { cap } from "./cap";
import { blend } from "./blend";
import { fault } from "./fault";

/**
 * Read a view source's station values.
 *
 * Refuses a broken source with its fault.
 */
export function values(
  source: IAutoMovieLoftViewSource.ISource,
  station: number,
): IAutoMovieResult<IAutoMovieLoftViewRead.IValues> {
  try {
    validate(source);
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
    return { success: false, reason: fault(station, error) };
  }
}

/** Read an outline's finite station value, whatever its derivatives. */
function value(
  outline: IAutoMovieViewOutline.IOutline,
  station: number,
  name: string,
): number {
  const result: IAutoMovieResult<number> = AutoMovieEngineViewOutlineRead.value(
    outline,
    station,
  );
  if (!result.success) throw new Error(`${name}: ${result.reason}`);
  return result.value;
}
