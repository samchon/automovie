import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import { LONG_GUN_FORE_END } from "../stage-mechanisms/LONG_GUN_FORE_END";
import { LONG_GUN_BARREL_RADIUS } from "./LONG_GUN_BARREL_RADIUS";

/** Authored measures of a long gun's build where its author gives none, metres. */
export const LONG_GUN_BUILD: Readonly<AutoMovieArchetypeLongGun.IBuild> = {
  barrelRadius: LONG_GUN_BARREL_RADIUS,
  windage: 0.0015,
  plug: 0.015,
  stockWidth: 0.04,
  stockHeight: 0.11,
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
  foreEndDiameter: LONG_GUN_FORE_END,
  foreEndLength: 0.2,
  foreEndDensity: 0.3,
  trigger: { width: 0.008, height: 0.02, depth: 0.006 },
  release: 0.5,
  stockColor: "#2c2f33",
  foreEndColor: "#55595f",
  steelColor: "#2c2f33",
  fittingColor: "#55595f",
  pipeColor: "#b08d57",
};
