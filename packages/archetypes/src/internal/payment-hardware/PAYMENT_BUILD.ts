import type { AutoMovieArchetypePaymentHardware } from "../../models/props/instrument/AutoMovieArchetypePaymentHardware";

/** The build of a card and of a terminal. The sizes are estimates that an author can state over. */
export const PAYMENT_BUILD: AutoMovieArchetypePaymentHardware.IBuild = {
  film: 0.1,
  corner: 0.06,
  chip: { x: -0.28, y: 0, width: 0.14, height: 0.2 },
  stripe: { x: 0, y: -0.3, width: 0.98, height: 0.2 },
  base: 0.36,
  chipGap: 0.08,
  deck: 0.9,
  swipeGap: 0.04,
  rail: 0.46,
  cover: 0.2,
  paperGap: 0.02,
  bevel: 0.05,
  screenRise: 0.06,
  screenBevel: 0.2,
  tearBar: { height: 0.12, depth: 0.04, rise: 0.05, bevel: 0.225 },
  screen: { x: 0, y: 0.13, width: 0.78, height: 0.26 },
  keyHeight: 2.5,
  keyBevel: 0.5,
  keyGap: 0.1,
  keypadRim: 0.1,
};
