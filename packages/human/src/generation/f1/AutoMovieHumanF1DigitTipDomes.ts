import type { IHumanTipDomeParams } from "../../internal/limbs/tip-dome/IHumanTipDomeParams";

/**
 * Pure F1 experimental specimen tip-dome closure presets (`Own` / `ESTIMATE`).
 *
 * Provenance and maturity:
 * - Half-ellipsoid axial-length-to-reach ratios (`lengthOverReach`) were read
 *   from F1's reference digit sections fitted by `r(d) = R sqrt(1 - (d / H)^2)`:
 *   index 1.78, middle 1.39, ring 1.36, little 1.45 -> `1.5` (`finger`, `Own`),
 *   thumb 1.09 -> `1.1` (`thumb`, `Own`), and big/lesser toes 0.73–1.08 ->
 *   `0.8` (`toe`, `Own`).
 * - `capRings: 30` (`ESTIMATE`) keeps quarter-turn polar cap ring steps below
 *   3 degrees per ring under flat shading.
 * - `leastShoulder: 0.3` and `corneredPhaseTurnRad: 0.1` (`ESTIMATE`) bound
 *   medial big-toe section corners so polar cap rings do not form facet fans.
 *
 * Provisional limitation: calibrated on one experimental specimen; future
 * multi-subject digit biometry should replace these group presets with
 * subject-level distal pad proportions.
 */
export const AutoMovieHumanF1DigitTipDomes: Readonly<
  Record<"finger" | "thumb" | "toe", IHumanTipDomeParams>
> = {
  finger: {
    lengthOverReach: 1.5,
    capRings: 30,
  },
  thumb: {
    lengthOverReach: 1.1,
    capRings: 30,
  },
  toe: {
    lengthOverReach: 0.8,
    capRings: 30,
    leastShoulder: 0.3,
    corneredPhaseTurnRad: 0.1,
  },
};
