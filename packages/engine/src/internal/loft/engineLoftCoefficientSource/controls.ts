import type { IAutoMovieConstructionOutlineParameter, IAutoMovieLoftChain, IAutoMovieLoftCoefficientSource, IAutoMovieStationHermite } from "@automovie/interface";
import { AutoMovieEngineLoftChain } from "../../../geometry/AutoMovieEngineLoftChain";
import { AutoMovieEngineStationHermite } from "../../../geometry/AutoMovieEngineStationHermite";
import { AutoMovieEngineViewParameter } from "../../../geometry/AutoMovieEngineViewParameter";

import { forward } from "./forward";
import { poleStation } from "./poleStation";

/**
 * Read the Hermite coefficient controls of the layer span holding a station.
 *
 * Outside the layers the end layer's source applies. Returns `null` where no
 * coefficient source is retained.
 */
export function controls(
  chain: IAutoMovieLoftChain,
  station: number,
): IAutoMovieLoftCoefficientSource.IControls | null {
  const rows: readonly IAutoMovieLoftChain.ILayer[] = chain.layers;
  let lo: number = 0;
  let hi: number = rows.length - 1;
  while (hi - lo > 1) {
    const middle: number = (lo + hi) >> 1;
    if (rows[middle]!.y <= station) lo = middle;
    else hi = middle;
  }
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
    if (pole === undefined || !AutoMovieEngineLoftChain.closed(chain, which))
      return null;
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
      !same(source.parameter, b.coefficientSource.parameter)
    )
      return null;
    left = endpoint(a);
    right = endpoint(b);
    from = a.y;
    to = b.y;
  }
  const first: number = AutoMovieEngineViewParameter.at(
    source.parameter,
    from,
  );
  const last: number = AutoMovieEngineViewParameter.at(source.parameter, to);
  const coordinate: number = AutoMovieEngineViewParameter.at(
    source.parameter,
    station,
  );
  if (last <= first)
    throw new Error(
      "coefficient source query has no increasing parameter interval",
    );
  const weights: number[][] = [0, 1, 2].map((order: number): number[] =>
    AutoMovieEngineStationHermite.weights(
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

/** Read a layer's Hermite endpoint in its retained parameter. */
function endpoint(layer: IAutoMovieLoftChain.ILayer): IAutoMovieStationHermite.IEnd {
  return {
    value: layer.coefficients,
    slope: layer.coefficientSource!.slopes,
    curvature: layer.coefficientSource!.curvatures,
  };
}

/**
 * Require present interpolation metadata to be complete.
 *
 * It must carry its map and matching derivative widths.
 */
function validate(layer: IAutoMovieLoftChain.ILayer): void {
  const source: IAutoMovieLoftCoefficientSource.ISource | undefined =
    layer.coefficientSource;
  if (
    source !== undefined &&
    (source.parameter === undefined ||
      source.slopes.length !== layer.coefficients.length ||
      source.curvatures.length !== layer.coefficients.length)
  )
    throw new Error(
      `coefficient source at station ${layer.y} has invalid parameter data`,
    );
}

/**
 * Compare two parameter maps numerically, so copied values still interpolate.
 */
function same(
  a: IAutoMovieConstructionOutlineParameter,
  b: IAutoMovieConstructionOutlineParameter,
): boolean {
  return a.type === "root"
    ? b.type === "root" && a.pole === b.pole && a.end === b.end
    : b.type === "angle" && a.bottom === b.bottom && a.top === b.top;
}
