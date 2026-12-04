import { AutoMovieEngineNaturalSpline } from "@automovie/engine";
import type { IAutoMovieHumanLegProfile, IAutoMovieHumanLegStations, IAutoMovieNaturalCubicSpline } from "@automovie/interface";
import { AutoMovieHumanLegStations } from "../../../generation/AutoMovieHumanLegStations";

import { joined } from "./joined";

export function channel(
  rows: readonly IAutoMovieHumanLegProfile.IRow[],
  bones: IAutoMovieHumanLegStations.IBones,
  k: number,
  ends: IAutoMovieHumanLegProfile.IEnds = {},
): IAutoMovieHumanLegProfile.Channel {
  /*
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
        at: AutoMovieHumanLegStations.heightAt(bones, r.segment, r.share),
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
  const placed: IAutoMovieHumanLegProfile.IKnot[] = joined(
    sorted,
    end(ends.bottom),
    end(ends.top),
  );
  for (let i: number = 1; i < placed.length; i++)
    if (placed[i]!.at <= placed[i - 1]!.at)
      throw new Error("Two landmark rows stand at one height");
  const spline: IAutoMovieNaturalCubicSpline = AutoMovieEngineNaturalSpline.create(
    placed.map((p: IAutoMovieHumanLegProfile.IKnot): number => p.at),
    placed.map((p: IAutoMovieHumanLegProfile.IKnot): number => p.value),
  );
  const low: number = placed[0]!.at;
  const high: number = placed[placed.length - 1]!.at;
  return (s: number): number =>
    AutoMovieEngineNaturalSpline.evaluate(
      spline,
      Math.min(high, Math.max(low, s)),
    );
}
