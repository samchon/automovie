import type { IHumanLashLaw } from "./IHumanLashLaw";

/**
 * Lash law shared by every generated person.
 *
 * Source: `lashes` in HumanGenProc's crates/procedural/src/brows.rs and
 * `Lid::anchor` in its brows/surface.rs at 63a1591e (MIT, Copyright (c) 2026
 * SamG-Coder and contributors). Its lengths are 8.15 mm above and 4.65 mm
 * below, of which the contract's authored length keeps the ratio. ESTIMATE: 150
 * upper lashes instead of its 125, which leave gaps in a woman's row.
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
  medialExclusion: 0.003,
  lateralExclusion: 0.0005,
};
