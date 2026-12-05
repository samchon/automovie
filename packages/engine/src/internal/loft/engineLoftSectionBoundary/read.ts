import type { IAutoMovieLoftSectionBoundary, IAutoMovieLoftViewRead, IAutoMovieResult, IAutoMovieViewSectionField } from "@automovie/interface";
import { AutoMovieEngineMath } from "../../../math/AutoMovieEngineMath";
import { AutoMovieEngineStationHermite } from "../../../geometry/AutoMovieEngineStationHermite";

import { admit } from "./admit";
import { valid } from "./valid";
import { copy } from "./copy";

/** Read a bridge's interpolated station jets, returning endpoints exactly. */
export function read(
  bridge: IAutoMovieLoftSectionBoundary.IBridge,
  station: number,
): IAutoMovieResult<IAutoMovieLoftViewRead.IJets> {
  const fault: string | null = admit(bridge, station);
  if (fault !== null) return { success: false, reason: fault };
  const [a, b]: readonly [
    IAutoMovieLoftSectionBoundary.IEnd,
    IAutoMovieLoftSectionBoundary.IEnd,
  ] = bridge.ends;
  if (station === a.station) return { success: true, value: copy(a.inputs) };
  if (station === b.station) return { success: true, value: copy(b.inputs) };
  const H: number = b.station - a.station;
  // The second station derivative scales by 1 / H^2, which a span this
  // narrow cannot hold in binary64.
  const square: number = H * H;
  const reciprocal: number = 1 / square;
  if (AutoMovieEngineMath.overflowsBinary64(reciprocal))
    return {
      success: false,
      reason:
        "The native continuation's physical second derivative is not representable over this span.",
    };
  const u: number = (station - a.station) / H;
  const rows: number[][] = [0, 1, 2].map((order: number): number[] =>
    AutoMovieEngineStationHermite.combine(
      bridge.controls[0],
      bridge.controls[1],
      AutoMovieEngineStationHermite.weights(u, H, order as 0 | 1 | 2, true),
    ),
  );
  const values: IAutoMovieViewSectionField.IStationJet[] = Array.from(
    { length: 8 },
    (_: unknown, q: number): IAutoMovieViewSectionField.IStationJet =>
      inverse([rows[0]![q]!, rows[1]![q]!, rows[2]![q]!], q < 4),
  );
  const inputs: IAutoMovieLoftViewRead.IJets = {
    extents: values.slice(0, 4),
    shoulders: values.slice(4),
  };
  return valid(inputs)
    ? { success: true, value: inputs }
    : {
        success: false,
        reason:
          "The native continuation's effective scalar2 overflows, underflows or reaches a shoulder boundary.",
      };
}

/**
 * Invert a log or logit station jet.
 *
 * The logistic complement is computed directly, not by subtraction.
 */
function inverse(jet: IAutoMovieViewSectionField.IStationJet, extent: boolean): IAutoMovieViewSectionField.IStationJet {
  if (extent) {
    const value: number = Math.exp(jet[0]);
    return [value, value * jet[1], value * (jet[2] + jet[1] * jet[1])];
  }
  const t: number = Math.exp(-Math.abs(jet[0]));
  const value: number = jet[0] >= 0 ? 1 / (1 + t) : t / (1 + t);
  const complement: number = jet[0] >= 0 ? t / (1 + t) : 1 / (1 + t);
  const factor: number = value * complement;
  return [
    value,
    factor * jet[1],
    factor * (jet[2] + (complement - value) * jet[1] * jet[1]),
  ];
}
