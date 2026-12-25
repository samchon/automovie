import * as AutoMovieGeometryBinary64Operations from "../../operations/AutoMovieGeometryBinary64Operations";
import type { RoundSplitBandForksCoefficients } from "./RoundSplitBandForksCoefficients";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/** The Hermite rounding minus the positive power, differentiated in station and clock. */
export function roundSplitBandForksCorrection(
  power: 1 | 2,
  t: number,
  width: number,
  dw: number,
  ddw: number,
  values: readonly number[],
  positive: boolean,
): RoundSplitBandForksCoefficients {
  let [p, v, vv] = values as [number, number, number];
  if (positive) {
    p -= power === 1 ? t : (t * t) / 2;
    v -= power === 1 ? 1 : t;
    vv -= power - 1;
  }
  const slope: number = power * p - t * v;
  const mixed: number = (power - 1) * v - t * vv;
  const bend: number = (power - 1) * slope - t * mixed;
  const w0: number = powBinary64(width, power - 2);
  const w1: number = w0 * width;
  return [
    w1 * width * p,
    w1 * dw * slope,
    w1 * v,
    w0 * dw * dw * bend + w1 * ddw * slope,
    w0 * dw * mixed,
    w0 * vv,
  ];
}
