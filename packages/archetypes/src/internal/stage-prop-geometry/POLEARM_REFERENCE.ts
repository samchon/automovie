import type { AutoMovieArchetypePolearm } from "../../models/weapons/AutoMovieArchetypePolearm";

/**
 * What a head's shape measures where its author says nothing, metres and
 * shares. All estimates; `socketShare` lies between what a lozenge blade of
 * each catalogued head's size leaves of that head's weight, 0.35 of the Met's
 * and 0.08 of the Welsh one.
 */
export const POLEARM_REFERENCE = {
  socketShare: 0.2,
  pointWidth: 0.002,
} as const satisfies Readonly<
  Partial<Record<AutoMovieArchetypePolearm.Dimension, number>>
>;
