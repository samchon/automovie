import type { ISanitaryConstructionEstimates } from "./ISanitaryConstructionEstimates";

/**
 * The construction sizes no source read gives, metres, each an estimate no
 * act reads and no band declares: `ring` and `lid`, a toilet seat ring's and
 * lid's thickness under and over the seat's cited height; `wall`, a shower
 * stall's wall thickness outside its cited inside; `seatThickness`, its
 * folding seat's under the seat's cited height.
 */
export const SANITARY_CONSTRUCTION_ESTIMATES: Readonly<ISanitaryConstructionEstimates> = {
  ring: 0.025,
  lid: 0.02,
  wall: 0.05,
  seatThickness: 0.03,
};
