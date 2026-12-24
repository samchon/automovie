import type { IHumanLashLaw } from "./IHumanLashLaw";

/**
 * Lash law shared by every generated person.
 *
 * The contract's authored length keeps the ratio of the upper lashes to the lower.
 * ESTIMATE: 150 upper lashes instead of the source's 125, which leave gaps in a
 * woman's row, and an inner end of 6 mm instead of 3, for no lash stands beside the
 * caruncle.
 *
 * @reference HumanGenProc crates/procedural/src/brows.rs at 63a1591e (MIT), `lashes`: the numbers of both
 *   rows, with lengths of 8.15 mm above and 4.65 mm below.
 * @reference HumanGenProc crates/procedural/src/brows/surface.rs at 63a1591e (MIT), `Lid::anchor`: the
 *   bare ends of the lid.
 */
export const HUMAN_LASH_LAW: IHumanLashLaw = {
  upper: {
    ranks: 5,
    candidates: 180,
    active: 150,
    length: 1,
    diameter: 0.000087,
    angle: 0.08,
    angleSpread: 0.13,
    curl: 1.1,
  },
  lower: {
    ranks: 3,
    candidates: 117,
    active: 78,
    length: 4.65 / 8.15,
    diameter: 0.000065,
    angle: 0.29,
    angleSpread: 0.12,
    curl: 0.73,
  },
  segments: 9,
  margin: 0.002,
  medialExclusion: 0.006,
  lateralExclusion: 0.0005,
};
