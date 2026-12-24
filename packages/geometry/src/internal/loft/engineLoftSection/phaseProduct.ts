
import type { Weight } from "./Weight";
import type { IAutoMovieLoftSectionPhase } from "../../../geometry/loft/IAutoMovieLoftSectionPhase";

/** Blend two phase readings by a station-only weight with the product rule. */
export function phaseProduct(
  a: IAutoMovieLoftSectionPhase,
  b: IAutoMovieLoftSectionPhase,
  w: Weight,
): IAutoMovieLoftSectionPhase {
  const out: IAutoMovieLoftSectionPhase = { p: [0, 0], t: [0, 0], tt: [0, 0] };
  for (const key of ["p", "t", "tt"] as const)
    for (let q: number = 0; q < 2; q++)
      out[key][q] = w[0] * a[key][q]! + w[1] * b[key][q]!;
  return out;
}
