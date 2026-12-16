import type { IHumanDigitNailRow } from "./IHumanDigitNailRow";
import type { IHumanDigitNailsParams } from "./IHumanDigitNailsParams";
import type { IHumanResolvedDigitNailParams } from "./IHumanResolvedDigitNailParams";

/**
 * Select the same biometric row for distal frame lookup, cache identity and
 * nail construction. Changing another ray cannot affect this selection.
 */
export function resolveHumanDigitNailParams(
  digit: string,
  params: IHumanDigitNailsParams,
): IHumanResolvedDigitNailParams {
  let row: IHumanDigitNailRow | undefined;
  for (const candidate of params.rows) {
    if (candidate.digit !== digit) continue;
    if (row !== undefined)
      throw new Error("nail params have duplicate rows for digit " + digit);
    row = candidate;
  }
  if (row === undefined)
    throw new Error("nail params have no row for digit " + digit);
  return {
    rows: [row],
    chordMm: params.chordMm,
    rollPriorSpreadRad: params.rollPriorSpreadRad,
    skinSampling: params.skinSampling,
    solver: params.solver,
  };
}
