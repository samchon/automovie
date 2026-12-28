import { DESK_STAND_REFERENCE } from "./DESK_STAND_REFERENCE";
import { LAVALIER_REFERENCE } from "./LAVALIER_REFERENCE";
import { MICROPHONE_PUBLISHED } from "./MICROPHONE_PUBLISHED";
import { STAND_REFERENCES } from "./STAND_REFERENCES";

/**
 * Every size and the mass of the reference microphone or stand of each kind, metres, degrees and
 * kilograms: what its maker publishes, and estimates beside it.
 */
export const MICROPHONE_PARTS = {
  handheld: MICROPHONE_PUBLISHED.handheld,
  ...STAND_REFERENCES.parts,
  lavalier: LAVALIER_REFERENCE,
  deskStand: DESK_STAND_REFERENCE,
} as const;
