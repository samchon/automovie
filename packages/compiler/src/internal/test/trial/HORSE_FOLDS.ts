/**
 * How far the hinges of a limb fold in the middle of its swing, degrees from the
 * square stance.
 *
 * The study gives the greatest folds and not their moments, so their place in the
 * swing is test data.
 *
 * @reference [Sensors 23(21):8832](https://doi.org/10.3390/s23218832): Tables A2 and A3 peak forelimb and hindlimb joint flexion excursions in horses.
 */
export const HORSE_FOLDS: Readonly<Record<"Fore" | "Hind", readonly { readonly of: string; readonly axis: string; readonly value: number }[]>> = {
  Fore: [{ of: "ForeCarpus", axis: "fold", value: 68.7 }, { of: "ForeFetlock", axis: "sink", value: -49.1 }, { of: "ForeElbow", axis: "open", value: -28.7 }],
  Hind: [{ of: "HindTarsus", axis: "open", value: -35.6 }, { of: "HindStifle", axis: "open", value: -39.1 }, { of: "HindFetlock", axis: "sink", value: -67.4 }],
};
