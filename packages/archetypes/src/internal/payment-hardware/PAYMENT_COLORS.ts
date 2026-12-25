import type { AutoMovieArchetypePaymentHardware } from "../../models/props/instrument/AutoMovieArchetypePaymentHardware";

/** Authored colors of a card and of a terminal, which an author may replace. */
export const PAYMENT_COLORS: Readonly<
  Record<AutoMovieArchetypePaymentHardware.Colored, string>
> = {
  core: "#2f4f8f",
  faces: "#35589e",
  chip: "#d4b25c",
  stripe: "#17171a",
  housing: "#26282c",
  slot: "#101113",
  deck: "#2e3136",
  screen: "#1d4a5c",
  tearBar: "#b9bcc2",
  keypad: "#1b1d20",
  keys: "#c9ccd0",
  cancel: "#b8433d",
  enter: "#4f9a5b",
};
