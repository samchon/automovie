import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import type { AutoMovieHumanEmptyProbes } from "../../generation/anatomy/AutoMovieHumanEmptyProbes";
import type { IAutoMovieHumanF1 } from "./f1-contracts/IAutoMovieHumanF1";
import { AutoMovieHumanF1 } from "./f1/AutoMovieHumanF1";

/**
 * The four fingers in order across the hand, from the index finger, each
 * neighbouring pair a gap.
 */
const FINGERS: readonly string[] = [
  "finger.index",
  "finger.middle",
  "finger.ring",
  "finger.pinky",
];

/**
 * Read both nostril cuts, the gap between reflected legs and the three
 * interdigital gaps from the same neutral families the capture assembles.
 * The thumb web lacks the opposing parallel walls this gap test requires.
 *
 * @throws {Error} At load, when a finger is missing from
 *   `AutoMovieHumanF1.NEUTRAL.digits`.
 */
export const HUMAN_F1_EMPTY_PROBES: AutoMovieHumanEmptyProbes.IListing = {
  cutters: AutoMovieHumanF1.CUTTERS,
  leg: AutoMovieHumanF1.NEUTRAL.body.leg,
  fingers: FINGERS.map((name: string): IAutoMovieHumanConicLoft.IFamily => {
    const digit: IAutoMovieHumanF1.IDigit | undefined =
      AutoMovieHumanF1.NEUTRAL.digits.find(
        (d: IAutoMovieHumanF1.IDigit): boolean => d.family.name === name,
      );
    if (digit === undefined)
      throw new Error(`f1 empty probes: no digit ${name}`);
    return digit.family;
  }),
};
