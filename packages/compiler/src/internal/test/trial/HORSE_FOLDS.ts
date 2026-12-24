/**
 * How far the hinges of a limb fold in the middle of its swing, degrees from the
 * square stance.
 *
 * The study gives the greatest folds and not their moments, so their place in the
 * swing is test data.
 *
 * @reference doi 10.3390/s23218832 (CC BY 4.0), tables A2 and A3, after Back and
 *   others: greatest flexion of carpus, fetlock and elbow of the fore limb, and
 *   excursion of tarsus and stifle with the flexion of the fetlock of the hind limb.
 */
export const HORSE_FOLDS: Readonly<Record<"Fore" | "Hind", readonly { readonly of: string; readonly axis: string; readonly value: number }[]>> = {
  Fore: [{ of: "ForeCarpus", axis: "fold", value: 68.7 }, { of: "ForeFetlock", axis: "sink", value: -49.1 }, { of: "ForeElbow", axis: "open", value: -28.7 }],
  Hind: [{ of: "HindTarsus", axis: "open", value: -35.6 }, { of: "HindStifle", axis: "open", value: -39.1 }, { of: "HindFetlock", axis: "sink", value: -67.4 }],
};
