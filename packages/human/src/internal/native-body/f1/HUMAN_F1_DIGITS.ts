import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanF1,
} from "@automovie/interface";

import { AutoMovieHumanF1DigitTipDomes } from "../../../generation/f1/AutoMovieHumanF1DigitTipDomes";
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
import { applyHumanDigitTipDome } from "../../limbs/tip-dome/applyHumanDigitTipDome";
import { humanRootMergeExtend } from "../../root-attachment/root-merge/humanRootMergeExtend";

/** A digit carried back into its limb (`HUMAN_F1_DIGIT_ROOTS`). */
function rooted(
  family: IAutoMovieHumanConicLoft.IFamily,
): IAutoMovieHumanConicLoft.IFamily {
  return humanRootMergeExtend(
    family,
    [
      ...HUMAN_F1_DIGIT_ROOTS.arm,
      ...HUMAN_F1_DIGIT_ROOTS.leg,
    ].find(({ digit }): boolean => digit === family.name)!.root,
  );
}

/**
 * The F1 digits sewn to the body, each merged onto its limb's closed end
 * (`HUMAN_F1_DIGIT_ROOTS`) with its half-ellipsoid distal tip dome built by
 * `applyHumanDigitTipDome` from `AutoMovieHumanF1DigitTipDomes`.
 */
export const HUMAN_F1_DIGITS: readonly IAutoMovieHumanF1.IDigit[] = [
  {
    family: rooted(
      applyHumanDigitTipDome(
        HUMAN_F1_FINGER_MIDDLE,
        AutoMovieHumanF1DigitTipDomes.finger,
      ),
    ),
    limb: "arm",
    knuckle: true,
  },
  {
    family: rooted(
      applyHumanDigitTipDome(
        HUMAN_F1_FINGER_RING,
        AutoMovieHumanF1DigitTipDomes.finger,
      ),
    ),
    limb: "arm",
    knuckle: true,
  },
  {
    family: rooted(
      applyHumanDigitTipDome(
        HUMAN_F1_FINGER_INDEX,
        AutoMovieHumanF1DigitTipDomes.finger,
      ),
    ),
    limb: "arm",
    knuckle: true,
  },
  {
    family: rooted(
      applyHumanDigitTipDome(
        HUMAN_F1_FINGER_PINKY,
        AutoMovieHumanF1DigitTipDomes.finger,
      ),
    ),
    limb: "arm",
    knuckle: true,
  },
  {
    family: rooted(
      applyHumanDigitTipDome(
        HUMAN_F1_FINGER_THUMB,
        AutoMovieHumanF1DigitTipDomes.thumb,
      ),
    ),
    limb: "arm",
    knuckle: false,
  },
  {
    family: rooted(
      applyHumanDigitTipDome(
        HUMAN_F1_TOE_BIG,
        AutoMovieHumanF1DigitTipDomes.toe,
      ),
    ),
    limb: "leg",
    knuckle: true,
  },
  {
    family: rooted(
      applyHumanDigitTipDome(
        HUMAN_F1_TOE_INDEX,
        AutoMovieHumanF1DigitTipDomes.toe,
      ),
    ),
    limb: "leg",
    knuckle: true,
  },
  {
    family: rooted(
      applyHumanDigitTipDome(
        HUMAN_F1_TOE_MIDDLE,
        AutoMovieHumanF1DigitTipDomes.toe,
      ),
    ),
    limb: "leg",
    knuckle: true,
  },
  {
    family: rooted(
      applyHumanDigitTipDome(
        HUMAN_F1_TOE_RING,
        AutoMovieHumanF1DigitTipDomes.toe,
      ),
    ),
    limb: "leg",
    knuckle: true,
  },
  {
    family: rooted(
      applyHumanDigitTipDome(
        HUMAN_F1_TOE_LITTLE,
        AutoMovieHumanF1DigitTipDomes.toe,
      ),
    ),
    limb: "leg",
    knuckle: true,
  },
];
