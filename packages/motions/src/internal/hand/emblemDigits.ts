import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanHandShape,
} from "@automovie/interface";

import { sided } from "../social-act/sided";
import { EMBLEM_DIGIT_CONTACTS } from "./EMBLEM_DIGIT_CONTACTS";
import { EMBLEM_DIGIT_POSES } from "./EMBLEM_DIGIT_POSES";

/** What every digit of one hand does while it shows an emblem. */
export function emblemDigits(
  side: AutoMovieHumanSide,
  emblem: IAutoMovieMotionHumanHandShape.Emblem,
): readonly IAutoMovieMotionHumanHand.ISequenceDigit[] {
  return [
    ...EMBLEM_DIGIT_POSES[emblem],
    ...(EMBLEM_DIGIT_CONTACTS[emblem] ?? []).map(({ digit, on }) => ({
      type: "contact" as const,
      digit,
      target: { type: "site" as const, site: sided(on, side) },
    })),
  ];
}
