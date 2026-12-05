import type { IApplianceConstructionEstimates } from "./IApplianceConstructionEstimates";

/**
 * The construction sizes no source read gives, metres, each an estimate no
 * act reads and no band declares:
 *
 * - `wall`: a fridge's wall; `door`: a door's thickness; `handle`: how far a
 *   fridge handle bar stands out from its door; `shelf`: a glass shelf's
 *   thickness.
 * - `plinth`, `fascia`: a cooker's drawn plinth and control fascia; `panel`: a
 *   washing machine's control panel, above its door.
 */
export const APPLIANCE_CONSTRUCTION_ESTIMATES: Readonly<IApplianceConstructionEstimates> = {
  wall: 0.04,
  door: 0.05,
  handle: 0.04,
  shelf: 0.006,
  plinth: 0.1,
  fascia: 0.1,
  panel: 0.15,
};
