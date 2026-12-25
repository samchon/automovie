import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";

/**
 * The measures of a long gun's build where its author gives none, metres. They
 * are estimates that an author can state over.
 */
export const LONG_GUN_BUILD: Readonly<AutoMovieArchetypeLongGun.IBuild> = {
  barrelRadius: 0.011,
  windage: 0.0015,
  plug: 0.015,
  stockWidth: 0.04,
  stockHeight: 0.11,
  stockBevel: 0.12,
  stockDrop: 0.035,
  stockNeck: 0.02,
  stockDensity: 0.5,
  handRoom: 0.175,
  wristRadius: 0.015,
  wristEnd: 0.08,
  receiverWidth: 0.045,
  receiverHeight: 0.07,
  receiverBack: 0.1,
  gripRadius: 0.02,
  gripBack: 0.055,
  gripDrop: 0.035,
  gripLength: 0.095,
  triggerDrop: 0.05,
  foreEndDiameter: 0.05,
  foreEndLength: 0.2,
  foreEndAt: 0.55,
  foreEndDensity: 0.3,
  trigger: { width: 0.008, height: 0.02, depth: 0.006 },
  triggerTravel: 0.006,
  release: 0.5,
};
