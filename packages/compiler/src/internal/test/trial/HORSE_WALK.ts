/**
 * The walk of a horse of 1.655 m.
 *
 * @reference Robilliard, Pfau and Wilson 2007, J Exp Biol 210:187, table 2, the row
 *   at 1.5 m/s: seconds of a pass and of the stance of a fore and a hind hoof. The
 *   shares of the pass at which the hooves land are those of an even walk.
 */
export const HORSE_WALK = {
  /** Metres at the withers of the measured horses. */
  withers: 1.655,
  /** Metres per second. */
  speed: 1.5,
  /** Seconds. */
  period: 0.904,
  /** Seconds. */
  stance: { Fore: 0.54, Hind: 0.563 },
  /** Shares of the pass. */
  landing: [
    { side: "left", place: "Fore", share: 0 },
    { side: "right", place: "Hind", share: 0.25 },
    { side: "right", place: "Fore", share: 0.5 },
    { side: "left", place: "Hind", share: 0.75 },
  ],
} as const;
