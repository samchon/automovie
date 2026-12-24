import type { IAutoMovieCoordinateReference } from "@automovie/interface";

import type { ITrialDigit } from "./ITrialDigit";
import { TRIAL_DIGITS } from "./TRIAL_DIGITS";
import type { TrialSide } from "./TrialSide";

/** The five digits of one hand, from the thumb on. */
export function digitsOf(body: string, side: TrialSide): readonly ITrialDigit[] {
  return TRIAL_DIGITS.map(({ name, later }) => {
    const bend = (segment: 1 | 2 | 3): IAutoMovieCoordinateReference => ({ body, of: `${side}${name}Joint${segment}`, axis: "bend" });
    return {
      name, later,
      links: [{ body, part: `${side}${name}1` }, { body, part: `${side}${name}2` }, { body, part: `${side}${name}3` }],
      bends: [bend(1), bend(2), bend(3)],
      spread: { body, of: `${side}${name}Joint1`, axis: "spread" },
    };
  });
}
