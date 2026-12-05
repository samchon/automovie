import type { IAutoMovieBodyMeasure } from "@automovie/interface";

import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeArmour } from "../../weapons/AutoMovieArchetypeArmour";

/**
 * Admit only the body's dimensions this kind uses, without inventing
 * anthropometric bands.
 */
export function admitCostumeMeasure(
  kind: AutoMovieArchetypeArmour.Kind,
  measure: Partial<IAutoMovieBodyMeasure>,
): void {
  const required: Readonly<
    Record<
      AutoMovieArchetypeArmour.Kind,
      readonly (keyof IAutoMovieBodyMeasure)[]
    >
  > = {
    openHelmet: ["headRadius"],
    closedHelmet: ["headRadius"],
    brimmedHelmet: ["headRadius"],
    cuirass: ["chestBreadth", "chestDepth", "shoulderHeight", "waistHeight"],
    mail: ["chestBreadth", "chestDepth"],
    gauntlet: ["forearmRadius", "hand"],
    vambrace: ["forearmRadius", "forearm"],
    greave: ["shankRadius", "shank"],
  };
  for (const field of required[kind]) {
    const value: number | undefined = measure[field];
    if (value === undefined || value <= 0)
      throw new AutoMovieArchetypeRefusal({
        kind: "parameter",
        archetype: "armour",
        axis: `measure.${field}`,
        value,
        feasible: null,
        reason: `${kind} needs a positive ${field} in metres`,
        fix: `supply the body's measured ${field} above zero`,
      });
  }
  if (kind === "cuirass" && measure.shoulderHeight! <= measure.waistHeight!)
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype: "armour",
      axis: "measure.shoulderHeight",
      value: measure.shoulderHeight,
      feasible: null,
      reason:
        "a cuirass needs the shoulders above the waist to have a positive height",
      fix: "supply canonical body heights with shoulderHeight above waistHeight",
    });
}
