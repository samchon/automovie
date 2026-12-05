import type { IAutoMovieLoftViewRead, IAutoMovieLoftViewSource, IAutoMovieResult, IAutoMovieViewOutline, IAutoMovieViewSectionField } from "@automovie/interface";
import { AutoMovieEngineViewOutlineRead } from "../../../geometry/AutoMovieEngineViewOutlineRead";
import { AutoMovieEngineViewSection } from "../../../geometry/AutoMovieEngineViewSection";

import type { CapReading } from "./CapReading";
import { chained } from "./chained";
import { SPLIT } from "./SPLIT";
import { validate } from "./validate";
import { cap } from "./cap";
import { blend } from "./blend";
import { fault } from "./fault";

/**
 * Read a view source's second-order station jets.
 *
 * Refuses a broken source with its fault.
 */
export function jets(
  source: IAutoMovieLoftViewSource.ISource,
  station: number,
): IAutoMovieResult<IAutoMovieLoftViewRead.IJets> {
  try {
    validate(source);
    const extents: IAutoMovieViewSectionField.IStationJet[] =
      source.extents.map(
        (
          outline: IAutoMovieViewOutline.IOutline,
          q: number,
        ): IAutoMovieViewSectionField.IStationJet => {
          const at: IAutoMovieViewSectionField.IStationJet = jet(
            outline,
            station,
            `extent ${q}`,
          );
          return q < 2 ? at : [-at[0], -at[1], -at[2]];
        },
      );
    let shoulders: IAutoMovieViewSectionField.IStationJet[];
    if (source.fullness.kind === "top")
      shoulders = source.fullness.shoulders.map(
        (
          outline: IAutoMovieViewOutline.IOutline,
          q: number,
        ): IAutoMovieViewSectionField.IStationJet =>
          jet(outline, station, `top shoulder ${q}`),
      );
    else {
      const owner: IAutoMovieViewSectionField.IStationJet = jet(
        source.fullness.owner,
        station,
        "shoulder",
      );
      shoulders =
        source.fullness.departures === null
          ? [owner, owner, owner, owner]
          : source.fullness.departures.map(
              (
                outline: IAutoMovieViewOutline.IOutline,
                q: number,
              ): IAutoMovieViewSectionField.IStationJet => {
                const departure: IAutoMovieViewSectionField.IStationJet = jet(
                  outline,
                  station,
                  `departure ${q}`,
                );
                return [
                  owner[0] + departure[0],
                  owner[1] + departure[1],
                  owner[2] + departure[2],
                ];
              },
            );
    }
    const w: CapReading = cap(source.caps, station);
    if (w.active && !chained(source))
      shoulders = shoulders.map(
        (
          r: IAutoMovieViewSectionField.IStationJet,
        ): IAutoMovieViewSectionField.IStationJet => {
          const difference: number =
            AutoMovieEngineViewSection.ELLIPSE - r[0];
          return [
            blend(r[0], w),
            w.complement * r[1] + w.jet[1] * difference,
            w.complement * r[2] - 2 * w.jet[1] * r[1] + w.jet[2] * difference,
          ];
        },
      );
    const out: IAutoMovieLoftViewRead.IJets = {
      extents,
      shoulders: shoulders.map(
        (
          at: IAutoMovieViewSectionField.IStationJet,
        ): IAutoMovieViewSectionField.IStationJet => [...at],
      ),
    };
    if (source.fullness.kind === "top" && source.fullness.touch !== null)
      out.touch = source.fullness.touch.map(
        (
          outline: IAutoMovieViewOutline.IOutline,
          q: number,
        ): IAutoMovieViewSectionField.IStationJet =>
          jet(outline, station, `touch ${q}`),
      );
    if (source.fullness.kind === "top" && source.fullness.splits !== null)
      out.splits = source.fullness.splits.map(
        (
          split: readonly IAutoMovieViewOutline.IOutline[],
          q: number,
        ): IAutoMovieViewSectionField.IStationJet[] =>
          split.map(
            (
              outline: IAutoMovieViewOutline.IOutline,
              k: number,
            ): IAutoMovieViewSectionField.IStationJet =>
              jet(outline, station, `split ${q} ${SPLIT[k]}`),
          ),
      );
    if (source.fullness.kind === "top" && source.fullness.pieces !== null)
      out.pieces = source.fullness.pieces.map(
        (
          list: readonly (readonly IAutoMovieViewOutline.IOutline[])[],
          q: number,
        ): IAutoMovieViewSectionField.IStationJet[][] =>
          list.map(
            (
              split: readonly IAutoMovieViewOutline.IOutline[],
              j: number,
            ): IAutoMovieViewSectionField.IStationJet[] =>
              split.map(
                (
                  outline: IAutoMovieViewOutline.IOutline,
                  k: number,
                ): IAutoMovieViewSectionField.IStationJet =>
                  jet(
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

/** Read an outline's required second-order station jet, never inferred. */
function jet(
  outline: IAutoMovieViewOutline.IOutline,
  station: number,
  name: string,
): IAutoMovieViewSectionField.IStationJet {
  const result: IAutoMovieResult<IAutoMovieViewOutline.IReading> =
    AutoMovieEngineViewOutlineRead.at(outline, station);
  if (!result.success) throw new Error(`${name}: ${result.reason}`);
  const reading: IAutoMovieViewOutline.IReading = result.value;
  if (reading.stationJet === null)
    throw new Error(
      `${name}: physical source2 is unavailable (${reading.stationJetStatus}).`,
    );
  return [reading.value, reading.stationJet[0], reading.stationJet[1]];
}
