
import { AutoMovieGeometryStationHermite } from "../../../geometry/curve/AutoMovieGeometryStationHermite";
import { at } from "../../curve/engineViewParameter/at";
import { sameParameter } from "../../curve/engineViewParameter/sameParameter";
import { closed } from "../engineLoftChain/closed";
import { locateLayerBracket } from "../loftChainSampling/locateLayerBracket";
import { endpoint } from "./endpoint";
import { forward } from "./forward";
import { poleStation } from "./poleStation";
import { validate } from "./validate";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftCoefficientSource } from "../../../geometry/loft/IAutoMovieLoftCoefficientSource";
import type { IAutoMovieStationHermite } from "../../../geometry/curve/IAutoMovieStationHermite";

/**
 * Read the Hermite coefficient controls of the layer span holding a station.
 *
 * Outside the layers the end layer's source applies. Returns `null` where no
 * coefficient source is retained.
 */
export function controls(
  chain: IAutoMovieLoftChain,
  station: number,
  bracket: readonly [number, number] = locateLayerBracket(
    chain.layers,
    station,
  ),
): IAutoMovieLoftCoefficientSource.IControls | null {
  const rows: readonly IAutoMovieLoftChain.ILayer[] = chain.layers;
  const [lo, hi] = bracket;
  const a: IAutoMovieLoftChain.ILayer = rows[lo]!;
  const b: IAutoMovieLoftChain.ILayer = rows[hi]!;
  validate(a);
  validate(b);
  const low: boolean = station < rows[0]!.y;
  const high: boolean = station > rows[rows.length - 1]!.y;
  const anchor: IAutoMovieLoftChain.ILayer = low
    ? rows[0]!
    : rows[rows.length - 1]!;
  const source: IAutoMovieLoftCoefficientSource.ISource | undefined =
    low || high ? anchor.coefficientSource : a.coefficientSource;
  if (source === undefined) return null;
  let left: IAutoMovieStationHermite.IEnd;
  let right: IAutoMovieStationHermite.IEnd;
  let from: number;
  let to: number;
  if (low || high) {
    const which: "bottom" | "top" = low ? "bottom" : "top";
    const pole: IAutoMovieLoftCoefficientSource.IEnd | undefined =
      source.ends[which];
    if (pole === undefined || !closed(chain, which)) return null;
    if (pole.station !== poleStation(source.parameter, which))
      throw new Error("coefficient pole endpoint differs from its parameter");
    if (low ? station < pole.station : station > pole.station) return null;
    left = low ? pole : endpoint(anchor);
    right = low ? endpoint(anchor) : pole;
    from = low ? pole.station : anchor.y;
    to = low ? anchor.y : pole.station;
  } else {
    if (
      b.coefficientSource === undefined ||
      !sameParameter(source.parameter, b.coefficientSource.parameter)
    )
      return null;
    left = endpoint(a);
    right = endpoint(b);
    from = a.y;
    to = b.y;
  }
  const first: number = at(source.parameter, from);
  const last: number = at(source.parameter, to);
  const coordinate: number = at(source.parameter, station);
  if (last <= first)
    throw new Error(
      "coefficient source query has no increasing parameter interval",
    );
  const weights: number[][] = [0, 1, 2].map((order: number): number[] =>
    AutoMovieGeometryStationHermite.weights(
      (coordinate - first) / (last - first),
      last - first,
      order as 0 | 1 | 2,
      true,
    ),
  );
  return {
    a: left,
    b: right,
    weights,
    change: forward(source.parameter, station),
  };
}
