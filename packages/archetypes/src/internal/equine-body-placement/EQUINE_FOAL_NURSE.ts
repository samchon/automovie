import type { IEquineFoalNurseShape } from "./IEquineFoalNurseShape";

/**
 * Where a suckling foal stands, facing in at the udder: its centre's distance
 * from the udder, metres, the degrees and radius of its turn in; its walking
 * speed and its pause before reaching: authored.
 */
export const EQUINE_FOAL_NURSE: Readonly<IEquineFoalNurseShape> = {
  out: 1.12,
  turn: 90,
  radius: 0.4,
  speed: 1,
  settle: 0.3,
  ease: 1,
};
