import { refuseGeometry } from "../../geometry-result/refuseGeometry";
import type {
  IAutoMovieLoftViewRead,
  IAutoMovieLoftViewSource,
  IAutoMovieViewOutline,
  IAutoMovieViewSectionField,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieEngineViewSection } from "../../../geometry/AutoMovieEngineViewSection";
import type { CapReading } from "./CapReading";
import { SPLIT } from "./SPLIT";
import { blend } from "./blend";
import { cap } from "./cap";
import { chained } from "./chained";
import { fault } from "./fault";
import { jet } from "./jet";
import { structure } from "./structure";

/**
 * Read a view source's second-order station jets.
 *
 * Refuses a broken source with its fault.
 */
export function jets(
  source: IAutoMovieLoftViewSource.ISource,
  station: number,
): IAutoMovieResult<IAutoMovieLoftViewRead.IJets, IAutoMovieGeometryError, null> {
  try {
    structure(source);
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
    return refuseGeometry("measurement", fault(station, error));
  }
}
