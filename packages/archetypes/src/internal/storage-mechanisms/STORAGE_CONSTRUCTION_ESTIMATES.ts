import "@automovie/engine";

import type { IStorageConstructionEstimates } from "./IStorageConstructionEstimates";

/**
 * The construction sizes no source read gives, metres, each an estimate:
 * `panel`, a door's, front's or wall's thickness; `pull`, how far a pull
 * stands off a front and how thick its bar is; `grip`, a pull's length;
 * `plinth`, a bookcase's base board under its lowest shelf.
 */
export const STORAGE_CONSTRUCTION_ESTIMATES: Readonly<IStorageConstructionEstimates> = {
  panel: 0.02,
  pull: 0.012,
  grip: 0.12,
  plinth: 0.12,
};
