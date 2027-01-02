import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeBarbell } from "../../../../templates/gym/AutoMovieArchetypeBarbell";
import { AutoMovieArchetypeSleeve } from "../../../../templates/gym/AutoMovieArchetypeSleeve";
import { MEASURE } from "../authored-measures/MEASURE";
import { BARBELL_BANDS } from "../load-models/BARBELL_BANDS";
import { BARBELL_COLORS } from "../load-models/BARBELL_COLORS";
import { BARBELL_RULE } from "../load-models/BARBELL_RULE";

/** What the shaft between the sleeves weighs: solid steel of its size, rounded. */
const SHAFT_KG: Readonly<Record<AutoMovieArchetypeBarbell.Kind, number>> = {
  mens: 6.3,
  womens: 5,
};

/** A straight bar of either kind, whose two sleeves share what the shaft leaves of its weight. */
export function declareBarbellPart(
  input: AutoMovieArchetypeBarbell.IPartParams = {},
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeBarbell.Kind = input.kind ?? "mens";
  const rule = (dimension: "length" | "diameter" | "mass"): number =>
    BARBELL_BANDS[kind][dimension]!.value;
  const {
    length = rule("length"),
    diameter = rule("diameter"),
    massKg = rule("mass"),
    shaftKg = SHAFT_KG[kind],
    between = BARBELL_RULE.between,
    shoulder = BARBELL_RULE.shoulder,
    sleeve = BARBELL_RULE.sleeve,
    grip = 0.6,
    hand = 0.1,
  } = input;
  const colors = { ...BARBELL_COLORS, ...input.colors };
  const sleeveParams = {
    color: colors.sleeves,
    length: MEASURE.times(0.5, MEASURE.less(length, between)),
    diameter: sleeve,
    collarWidth: shoulder,
    kg: MEASURE.times(0.5, MEASURE.less(massKg, shaftKg)),
  };
  const side = (plates: AutoMovieArchetypeSleeve.ILoading["leftPlates"]) =>
    AutoMovieArchetypeSleeve.part({
      ...sleeveParams,
      fitSpec: input.fitSpec,
      clearance: input.clearance,
      plates,
    });
  return AutoMovieArchetypeSleeve.bar({
    color: colors.shaft,
    between,
    shaftDiameter: diameter,
    grip,
    hand,
    shaftKg,
    leftSleeve: side(input.leftPlates),
    rightSleeve: side(input.rightPlates),
  });
}
