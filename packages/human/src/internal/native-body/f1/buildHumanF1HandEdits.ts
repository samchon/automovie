import { HUMAN_F1_DIGIT_ROOTS } from "../../digit/f1-digit-roots/HUMAN_F1_DIGIT_ROOTS";
import type { HumanHandSketch } from "../../limbs/distal-wall/HumanHandSketch";
import { buildHumanDigits } from "../../limbs/distal-wall/buildHumanDigits";
import { buildHumanHandSketches } from "../../limbs/distal-wall/buildHumanHandSketches";
import { editHumanHandSketches } from "../../limbs/distal-wall/editHumanHandSketches";
import type { IHumanNeutralAssembly } from "../placement/IHumanNeutralAssembly";
import { AutoMovieHumanF1DigitTipDomes } from "./AutoMovieHumanF1DigitTipDomes";
import { HUMAN_F1_HAND_SKETCHES } from "./HUMAN_F1_HAND_SKETCHES";

/** Construct the edited palm and rays before preparing the shared registration bank. */
export function buildHumanF1HandEdits(
  neutral: IHumanNeutralAssembly,
  edits: Readonly<Record<string, readonly HumanHandSketch[]>>,
): IHumanNeutralAssembly {
  const digits = [...neutral.digits];
  let hand = neutral.body.hand;
  for (const [name, values] of Object.entries(edits)) {
    if (!Object.hasOwn(HUMAN_F1_HAND_SKETCHES, name)) throw new RangeError("Unknown hand sketch " + name);
    const sketch = HUMAN_F1_HAND_SKETCHES[name]!;
    const rows = editHumanHandSketches(sketch.rows, values);
    if (name === "hand") {
      hand = { ...hand, ...buildHumanHandSketches(hand, { ...sketch, rows }) };
      continue;
    }
    const index = digits.findIndex((item) => item.limb === "arm" && item.family.name === name);
    const digit = digits[index];
    if (!digit) throw new RangeError("Missing finger " + name);
    const family = { ...digit.family, ...buildHumanHandSketches(digit.family, { ...sketch, rows }) };
    const dome = name === "finger.thumb" ? AutoMovieHumanF1DigitTipDomes.thumb : AutoMovieHumanF1DigitTipDomes.finger;
    digits[index] = buildHumanDigits([{ ...digit, family, dome }], HUMAN_F1_DIGIT_ROOTS)[0]!;
  }
  return { ...neutral, body: { ...neutral.body, hand }, digits };
}
