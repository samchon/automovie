import type { AutoMovieCoreGarmentContact as Contact } from "@automovie/core";

import type { ISkirtRelaxation } from "./ISkirtRelaxation";
import { sameSkirtFeatures } from "./sameSkirtFeatures";

/**
 * Aitken relaxation for alternating support iterates. Use the secant of
 * the last two displacement residuals only on the same contact features.
 * A shorter step stays on the previously checked chord. It still needs a
 * fresh support solve and cannot establish equilibrium by interpolation.
 */
export function relaxSkirtSupport(
  start: Float64Array,
  trial: Float64Array,
  active: readonly Contact.ISupport[],
  previous?: ISkirtRelaxation,
): ISkirtRelaxation {
  const delta: Float64Array = trial.map((x, i) => x - start[i]!);
  const full: ISkirtRelaxation = { active, delta, fraction: 1 };
  if (!previous || !sameSkirtFeatures(active, previous.active)) return full;
  let product: number = 0;
  let numerator: number = 0;
  let denominator: number = 0;
  for (let i: number = 0; i < delta.length; ++i) {
    const old: number = previous.delta[i]!;
    const difference: number = delta[i]! - old;
    product += delta[i]! * old;
    numerator += old * difference;
    denominator += difference * difference;
  }
  if (!(product < 0 && denominator > 0)) return full;
  const fraction: number = -previous.fraction * numerator / denominator;
  return fraction > 0 && fraction < 1 ? { active, delta, fraction } : full;
}
