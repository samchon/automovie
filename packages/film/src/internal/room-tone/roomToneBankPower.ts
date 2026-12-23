import type { IRoomToneBand } from "./IRoomToneBand";
import type { IRoomToneSlope } from "./IRoomToneSlope";
import { roomToneBandResponse } from "./roomToneBandResponse";
import { roomToneSlopePower } from "./roomToneSlopePower";

/**
 * Power gain of the filters for white input: the mean of their power response
 * over a midpoint grid in (0, π), which equals the output variance over the
 * input variance.
 *
 * A grid of N points errs by the output's correlation at a lag of 2N samples,
 * so the run-in of the filters is a sufficient N.
 */
export function roomToneBankPower(
  slope: readonly IRoomToneSlope[],
  bands: readonly IRoomToneBand[],
  points: number,
): number {
  let sum: number = 0;
  for (let index: number = 0; index < points; ++index) {
    const omega: number = (Math.PI * (index + 0.5)) / points;
    let re: number = 0;
    let im: number = 0;
    for (const band of bands) {
      const [hr, hi]: readonly [number, number] = roomToneBandResponse(
        band,
        omega,
      );
      re += band.gain * hr;
      im += band.gain * hi;
    }
    sum += roomToneSlopePower(slope, omega) * (re * re + im * im);
  }
  return sum / points;
}
