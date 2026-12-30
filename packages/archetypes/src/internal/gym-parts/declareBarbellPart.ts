import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeBarbell } from "../../models/gym/AutoMovieArchetypeBarbell";
import { AutoMovieArchetypeSleeve as Sleeve } from "../../models/gym/AutoMovieArchetypeSleeve";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { publishedSize } from "../authored-measures/publishedSize";
import { BARBELL_BANDS } from "../load-models/BARBELL_BANDS";
import { BARBELL_RULE } from "../load-models/BARBELL_RULE";
import { LOAD_COLORS } from "../load-models/LOAD_COLORS";
import { barSleeves } from "./barSleeves";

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
  const rule = (dimension: "length" | "diameter" | "mass"): ReturnType<typeof publishedSize> =>
    publishedSize(BARBELL_BANDS[kind][dimension]!);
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
  const colors = { ...LOAD_COLORS.barbell, ...input.colors };
  return Sleeve.bar({
    color: colors.shaft,
    between,
    shaftDiameter: diameter,
    grip,
    hand,
    shaftKg,
    ...barSleeves(
      {
        color: colors.sleeves,
        length: M.times(0.5, M.less(length, between)),
        diameter: sleeve,
        collarWidth: shoulder,
        kg: M.times(0.5, M.less(massKg, shaftKg)),
      },
      input,
    ),
  });
}
