import { AutoMovieGeometryNaturalSpline } from "@automovie/geometry";
import type {
  IAutoMovieHumanLegProfile,
  IAutoMovieHumanLegStations,
  IAutoMovieNaturalCubicSpline,
} from "@automovie/interface";

import { humanLegStationsHeightAt } from "../leg-stations/humanLegStationsHeightAt";
import { humanLegProfileJoined } from "./humanLegProfileJoined";

/**
 * One channel of a table as a function of the station.
 *
 * @param rows The table's rows; a thigh row and a shank row may be mixed.
 * @param bones The joints' heights, which place the rows.
 * @param k Index of the channel in each row's values.
 * @param ends The rings the table ends on.
 * @returns The natural spline through the rows by station, held past the end
 *   rows.
 * @throws {Error} When two rows stand at one height or a row lacks the
 *   channel.
 */
export function humanLegProfileChannel(
  rows: readonly IAutoMovieHumanLegProfile.IRow[],
  bones: IAutoMovieHumanLegStations.IBones,
  k: number,
  ends: IAutoMovieHumanLegProfile.IEnds = {},
): IAutoMovieHumanLegProfile.Channel {
  /**
   * The channel's value in a row; a row shorter than the channel index
   * leaves the index unset.
   */
  function read(values: readonly number[]): number {
    const value: number | undefined = values[k];
    if (value === undefined)
      throw new Error(`A landmark row lacks channel ${k}`);
    return value;
  }
  const sorted: IAutoMovieHumanLegProfile.IKnot[] = rows
    .map(
      (
        r: IAutoMovieHumanLegProfile.IRow,
      ): IAutoMovieHumanLegProfile.IKnot => ({
        at: humanLegStationsHeightAt(bones, r.segment, r.share),
        value: read(r.values),
      }),
    )
    .sort(
      (
        a: IAutoMovieHumanLegProfile.IKnot,
        b: IAutoMovieHumanLegProfile.IKnot,
      ): number => a.at - b.at,
    );
  function end(
    e: IAutoMovieHumanLegProfile.IEnd | undefined,
  ): IAutoMovieHumanLegProfile.IKnot | undefined {
    return e === undefined ? undefined : { at: e.at, value: read(e.values) };
  }
  const placed: IAutoMovieHumanLegProfile.IKnot[] = humanLegProfileJoined(
    sorted,
    end(ends.bottom),
    end(ends.top),
  );
  for (let i: number = 1; i < placed.length; i++)
    if (placed[i]!.at <= placed[i - 1]!.at)
      throw new Error("Two landmark rows stand at one height");
  const spline: IAutoMovieNaturalCubicSpline = AutoMovieGeometryNaturalSpline.create(
    placed.map((p: IAutoMovieHumanLegProfile.IKnot): number => p.at),
    placed.map((p: IAutoMovieHumanLegProfile.IKnot): number => p.value),
  );
  const low: number = placed[0]!.at;
  const high: number = placed[placed.length - 1]!.at;
  return (s: number): number =>
    AutoMovieGeometryNaturalSpline.evaluate(
      spline,
      Math.min(high, Math.max(low, s)),
    );
}
