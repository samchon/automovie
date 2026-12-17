
import type { IAutoMovieHumanF1 } from "../f1-contracts/IAutoMovieHumanF1";
import { HUMAN_F1_DIGIT_ROOTS } from "../../digit/f1-digit-roots/HUMAN_F1_DIGIT_ROOTS";
import { HUMAN_F1_FINGER_INDEX } from "../../digit/f1-fingers/HUMAN_F1_FINGER_INDEX";
import { HUMAN_F1_FINGER_MIDDLE } from "../../digit/f1-fingers/HUMAN_F1_FINGER_MIDDLE";
import { HUMAN_F1_FINGER_PINKY } from "../../digit/f1-fingers/HUMAN_F1_FINGER_PINKY";
import { HUMAN_F1_FINGER_RING } from "../../digit/f1-fingers/HUMAN_F1_FINGER_RING";
import { HUMAN_F1_FINGER_THUMB } from "../../digit/f1-fingers/HUMAN_F1_FINGER_THUMB";
import { HUMAN_F1_TOE_BIG } from "../../digit/f1-toes/HUMAN_F1_TOE_BIG";
import { HUMAN_F1_TOE_INDEX } from "../../digit/f1-toes/HUMAN_F1_TOE_INDEX";
import { HUMAN_F1_TOE_LITTLE } from "../../digit/f1-toes/HUMAN_F1_TOE_LITTLE";
import { HUMAN_F1_TOE_MIDDLE } from "../../digit/f1-toes/HUMAN_F1_TOE_MIDDLE";
import { HUMAN_F1_TOE_RING } from "../../digit/f1-toes/HUMAN_F1_TOE_RING";
import { buildHumanDigits } from "../../limbs/distal-wall/buildHumanDigits";
import { AutoMovieHumanF1DigitTipDomes } from "./AutoMovieHumanF1DigitTipDomes";

/** Reference rays in surface assembly order, independent of root lookup order. */
export const HUMAN_F1_DIGITS: readonly IAutoMovieHumanF1.IDigit[] = buildHumanDigits(
  [
    {
      family: HUMAN_F1_FINGER_MIDDLE,
      limb: "arm",
      knuckle: true,
      dome: AutoMovieHumanF1DigitTipDomes.finger,
    },
    {
      family: HUMAN_F1_FINGER_RING,
      limb: "arm",
      knuckle: true,
      dome: AutoMovieHumanF1DigitTipDomes.finger,
    },
    {
      family: HUMAN_F1_FINGER_INDEX,
      limb: "arm",
      knuckle: true,
      dome: AutoMovieHumanF1DigitTipDomes.finger,
    },
    {
      family: HUMAN_F1_FINGER_PINKY,
      limb: "arm",
      knuckle: true,
      dome: AutoMovieHumanF1DigitTipDomes.finger,
    },
    {
      family: HUMAN_F1_FINGER_THUMB,
      limb: "arm",
      knuckle: false,
      dome: AutoMovieHumanF1DigitTipDomes.thumb,
    },
    {
      family: HUMAN_F1_TOE_BIG,
      limb: "leg",
      knuckle: true,
      dome: AutoMovieHumanF1DigitTipDomes.toe,
    },
    {
      family: HUMAN_F1_TOE_INDEX,
      limb: "leg",
      knuckle: true,
      dome: AutoMovieHumanF1DigitTipDomes.toe,
    },
    {
      family: HUMAN_F1_TOE_MIDDLE,
      limb: "leg",
      knuckle: true,
      dome: AutoMovieHumanF1DigitTipDomes.toe,
    },
    {
      family: HUMAN_F1_TOE_RING,
      limb: "leg",
      knuckle: true,
      dome: AutoMovieHumanF1DigitTipDomes.toe,
    },
    {
      family: HUMAN_F1_TOE_LITTLE,
      limb: "leg",
      knuckle: true,
      dome: AutoMovieHumanF1DigitTipDomes.toe,
    },
  ],
  HUMAN_F1_DIGIT_ROOTS,
);
