import { HUMAN_F1_DIGIT_ROOTS } from "../../digit/f1-digit-roots/HUMAN_F1_DIGIT_ROOTS";
import { HUMAN_F1_TOE_SKETCHES } from "../../digit/f1-toes/HUMAN_F1_TOE_SKETCHES";
import type { HumanToeSketch } from "../../limbs/distal-wall/HumanToeSketch";
import { buildHumanDigits } from "../../limbs/distal-wall/buildHumanDigits";
import { buildHumanToeSketches } from "../../limbs/distal-wall/buildHumanToeSketches";
import { editHumanToeSketches } from "../../limbs/distal-wall/editHumanToeSketches";
import type { IAutoMovieHumanF1 } from "../f1-contracts/IAutoMovieHumanF1";
import { AutoMovieHumanF1DigitTipDomes } from "./AutoMovieHumanF1DigitTipDomes";

/** Recompute the tip on the unburied wall, then register only the edited toe rays. */
export function buildHumanF1ToeEdits(
  digits: readonly IAutoMovieHumanF1.IDigit[],
  edits: Readonly<Record<string, readonly HumanToeSketch[]>>,
): IAutoMovieHumanF1.IDigit[] {
  const result = [...digits];
  for (const [name, values] of Object.entries(edits)) {
    const index = digits.findIndex((digit) => digit.limb === "leg" && digit.family.name === name);
    const digit = digits[index];
    const sketch = HUMAN_F1_TOE_SKETCHES[name];
    if (!digit || !sketch) throw new RangeError("Unknown toe sketch " + name);
    const rows = editHumanToeSketches(sketch.rows, values);
    const family = {
      ...digit.family,
      ...buildHumanToeSketches(digit.family, rows, sketch.poleOffsetMm),
    };
    result[index] = buildHumanDigits([
      { ...digit, family, dome: AutoMovieHumanF1DigitTipDomes.toe },
    ], HUMAN_F1_DIGIT_ROOTS)[0]!;
  }
  return result;
}
