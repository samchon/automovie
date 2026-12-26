import type { IAutoMovieViewSectionField } from "../../../geometry/loft/IAutoMovieViewSectionField";
import { expBinary64 } from "../../binary64/binary64Operations";

/**
 * Invert a log or logit station jet.
 *
 * The logistic complement is computed directly, not by subtraction.
 */
export function inverse(
  jet: IAutoMovieViewSectionField.IStationJet,
  extent: boolean,
): IAutoMovieViewSectionField.IStationJet {
  if (extent) {
    const value: number = expBinary64(jet[0]);
    return [value, value * jet[1], value * (jet[2] + jet[1] * jet[1])];
  }
  const t: number = expBinary64(-Math.abs(jet[0]));
  const value: number = jet[0] >= 0 ? 1 / (1 + t) : t / (1 + t);
  const complement: number = jet[0] >= 0 ? t / (1 + t) : 1 / (1 + t);
  const factor: number = value * complement;
  return [
    value,
    factor * jet[1],
    factor * (jet[2] + (complement - value) * jet[1] * jet[1]),
  ];
}
