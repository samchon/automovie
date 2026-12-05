import "@automovie/engine";

/*
 * How createInstrument builds an upright piano with its case, keyboard
 * of 88 keys numbered from the bottom, fallboard and damper pedal.
 *
 * The piano stands with its back at the origin's `Z` and the keyboard toward
 * `+Z`, centred on `X`; a player faces it along `-Z`, so the bass, at the
 * player's left, is at `-X`.
 */
/**
 * The keys of a modern piano.
 */
export const KEYBOARD_CONSTRUCTION_KEYS: number = 88;
