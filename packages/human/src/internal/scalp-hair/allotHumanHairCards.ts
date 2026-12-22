import type { IAutoMovieHumanScalpHair } from "@automovie/interface";

import { HUMAN_HAIR_BASE } from "./HUMAN_HAIR_BASE";
import { HUMAN_HAIR_HELICES } from "./HUMAN_HAIR_HELICES";
import type { IHumanHairAllocation } from "./IHumanHairAllocation";
import type { IHumanHairHelix } from "./IHumanHairHelix";
import { countHumanHairSteps } from "./countHumanHairSteps";

/**
 * Share one budget of card segments between the count, the width and the steps
 * that a cut of this length needs.
 *
 * ESTIMATE: the budget is the 1,601 cards of 19 steps whose coverage the crop
 * pilot inspected. A card is a fifth as wide as it is long, so short hair shows
 * no wide straight edge. A step spans 7 mm. The flat layer covers a scalp of
 * 0.065 m2 three and a half times within a third of the budget. A long tight
 * curl keeps 1,000 cards and exceeds the budget.
 *
 * @param hair Cut with a curl class that has a helix.
 */
export function allotHumanHairCards(
  hair: Pick<IAutoMovieHumanScalpHair, "curl" | "length">,
): IHumanHairAllocation & Required<Pick<IHumanHairAllocation, "base" | "steps">> {
  const helix: IHumanHairHelix | null | undefined = HUMAN_HAIR_HELICES[hair.curl];
  if (helix === undefined)
    throw new RangeError(`hair.curl ${hair.curl} has no helix.`);
  const length: number = hair.length / 1000;
  const flat: number = Math.min(HUMAN_HAIR_BASE.length, length);
  const base: { readonly count: number; readonly width: number } = {
    count: Math.floor(Math.min(
      LAYERS * SCALP / (flat * widen(flat)),
      BUDGET / 3 / HUMAN_HAIR_BASE.steps,
    )),
    width: widen(flat),
  };
  const steps: number = Math.min(19, Math.max(4, Math.ceil(length / CHORD)));
  const axis: number = helix === null
    ? length
    : length * helix.pitch / Math.hypot(helix.pitch, 2 * Math.PI * helix.radius);
  return {
    count: Math.max(FEWEST, Math.floor(
      (BUDGET - HUMAN_HAIR_BASE.steps * base.count) /
        countHumanHairSteps(helix, axis, steps),
    )),
    width: widen(length),
    steps,
    base,
  };
}

/** Width of a card this long, metres. */
function widen(length: number): number {
  return Math.min(0.018, Math.max(0.0035, length / 5));
}

/** Segments over all cards. */
const BUDGET: number = 1601 * 19;

/** Fewest combed cards. */
const FEWEST: number = 1000;

/** Length of a step, metres. */
const CHORD: number = 0.007;

/** Scalp area, square metres. */
const SCALP: number = 0.065;

/** Flat cards over each point of the scalp. */
const LAYERS: number = 3.5;
