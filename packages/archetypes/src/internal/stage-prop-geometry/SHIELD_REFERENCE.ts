import type { AutoMovieArchetypeShield } from "../../models/weapons/AutoMovieArchetypeShield";
import { SHIELD_BOARD } from "./SHIELD_BOARD";
import { SHIELD_BOSS } from "./SHIELD_BOSS";
import { SHIELD_GRIP } from "./SHIELD_GRIP";

const EVERY = {
  bossRadius: SHIELD_BOSS,
  bossWall: 0.0015,
  gripDiameter: SHIELD_GRIP,
} as const;

/** What each shield measures where its author says nothing, metres; all authored. */
export const SHIELD_REFERENCE = {
  buckler: { ...EVERY, boardThickness: SHIELD_BOARD.buckler },
  round: { ...EVERY, boardThickness: SHIELD_BOARD.round },
  strapped: {
    ...EVERY,
    boardThickness: SHIELD_BOARD.strapped,
    gripLength: 0.14,
    gripRoom: 0.035,
    strapWidth: 0.05,
    strapThickness: 0.004,
    armRoom: 0.1,
  },
} as const satisfies Readonly<
  Record<
    AutoMovieArchetypeShield.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeShield.Dimension, number>>>
  >
>;
