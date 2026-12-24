
import type { IPreparedConicJet1 } from "./IPreparedConicJet1";
import type { IAutoMovieViewSectionField } from "../../../geometry/loft/IAutoMovieViewSectionField";

/**
 * Precompute the 8 quarter-orientation (`q in 0..3`, `reverse in {0, 1}`)
 * station-only conic scalars once per station outside the per-phase closure.
 *
 * Every scalar matches `evaluate1Conic` bitwise (`Object.is`).
 */
export function prepare1Conic(
  extents: readonly IAutoMovieViewSectionField.IStationJet[],
  shoulders: readonly IAutoMovieViewSectionField.IStationJet[],
): IPreparedConicJet1 {
  const w0Arr: Float64Array = new Float64Array(8);
  const twoW0Arr: Float64Array = new Float64Array(8);
  const twoW1Arr: Float64Array = new Float64Array(8);
  const scaleArr: Float64Array = new Float64Array(8);
  const a0Arr: Float64Array = new Float64Array(8);
  const a1Arr: Float64Array = new Float64Array(8);
  const b0Arr: Float64Array = new Float64Array(8);
  const b1Arr: Float64Array = new Float64Array(8);

  for (let q: number = 0; q < 4; ++q) {
    const first: IAutoMovieViewSectionField.IStationJet = extents[q]!;
    const second: IAutoMovieViewSectionField.IStationJet =
      extents[(q + 1) % 4]!;
    const shoulder: IAutoMovieViewSectionField.IStationJet = shoulders[q]!;
    const r0: number = shoulder[0];
    const r1: number = shoulder[1];
    const oneMinusR: number = 1 - r0;
    const w0: number = r0 / oneMinusR;
    const w1: number = (r1 - w0 * (0 - r1)) / oneMinusR;
    const twoW0: number = 2 * w0;
    const twoW1: number = 0 * w0 + 2 * w1;

    for (let rev: number = 0; rev < 2; ++rev) {
      const slot: number = q * 2 + rev;
      const aJet: IAutoMovieViewSectionField.IStationJet =
        rev === 1 ? second : first;
      const bJet: IAutoMovieViewSectionField.IStationJet =
        rev === 1 ? first : second;
      const rawA0: number = aJet[0];
      const rawA1: number = aJet[1];
      const rawB0: number = bJet[0];
      const rawB1: number = bJet[1];
      const scale: number = Math.max(Math.abs(rawA0), Math.abs(rawB0));
      const A0: number = rawA0 / scale;
      const A1: number = (rawA1 - A0 * 0) / scale;
      const B0: number = rawB0 / scale;
      const B1: number = (rawB1 - B0 * 0) / scale;
      w0Arr[slot] = w0;
      twoW0Arr[slot] = twoW0;
      twoW1Arr[slot] = twoW1;
      scaleArr[slot] = scale;
      a0Arr[slot] = A0;
      a1Arr[slot] = A1;
      b0Arr[slot] = B0;
      b1Arr[slot] = B1;
    }
  }

  return {
    w0: w0Arr,
    twoW0: twoW0Arr,
    twoW1: twoW1Arr,
    scale: scaleArr,
    a0: a0Arr,
    a1: a1Arr,
    b0: b0Arr,
    b1: b1Arr,
  };
}
