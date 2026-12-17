import type {
  IAutoMovieMotionEquine,
  IAutoMovieMotionMovementRecurring,
} from "@automovie/interface";

/**
 * How often a standing horse does each thing.
 *
 * - The swish, the twitch, the ear, the head shake, the stamps, the kick and the
 *   nibble are the horses among flies of Caro et al. 2019 (PLoS ONE
 *   14:e0210831, Table 2).
 * - The yawn is the domestic horses' mean of 0.68 an hour, 1.22 in stallions and
 *   0.33 in mares by the median (Górecka-Bruzda et al. 2016,
 *   doi:10.1007/s00114-016-1395-7).
 * - The rest of a hind limb is 15 % of the time on the left and 17 % on the right
 *   in sound horses overnight (PMC11598077).
 * - The paw is 9.1 % of the morning observations of the horses that pawed (Butler
 *   and Houpt 2014, J Equine Sci 25:57-59).
 */
export const EQUINE_HABITS: Readonly<
  Record<
    IAutoMovieMotionEquine.Habit,
    IAutoMovieMotionMovementRecurring.IAct["often"]
  >
> = {
  rest: { type: "share", share: 0.15 + 0.17 },
  swish: { type: "rate", rate: 43.2 },
  twitch: { type: "rate", rate: 24.28 },
  ear: { type: "rate", rate: 1.38 },
  headShake: { type: "rate", rate: 4.6 },
  stampFore: { type: "rate", rate: 0.28 },
  stampHind: { type: "rate", rate: 0.39 },
  kick: { type: "rate", rate: 0.01 },
  nibble: { type: "rate", rate: 1.45 },
  paw: { type: "share", share: 0.091 },
  yawn: { type: "rate", rate: 0.68 / 60 },
};
