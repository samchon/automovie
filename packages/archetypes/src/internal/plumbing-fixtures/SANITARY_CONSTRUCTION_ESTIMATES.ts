import type { ISanitaryConstructionEstimates } from "./ISanitaryConstructionEstimates";

/*
 * The parts and contacts the named plumbing fixture producers build from their
 * drawn dimensions, with the estimated construction sizes.
 *
 * Every function places its fixture with its back against the wall at the
 * origin's `Z`, centred on `X`, on the floor. Every contact's place and every
 * articulation's range comes from a cited band or is derived from one; the
 * estimates below size only parts no act reads.
 */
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
