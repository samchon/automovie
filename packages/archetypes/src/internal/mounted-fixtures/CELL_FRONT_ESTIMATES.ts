import type { ICellFrontEstimates } from "./ICellFrontEstimates";

/**
 * The construction sizes no source read gives, metres, each an estimate no act
 * reads and no band declares: `flat`, a horizontal flat bar's width across the
 * grille; the grip contacts are the round bars only.
 */
export const CELL_FRONT_ESTIMATES: Readonly<ICellFrontEstimates> = {
  flat: 0.05,
};
