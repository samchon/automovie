import type { IStandingFittings } from "./IStandingFittings";

/** Authored colors of what standing passengers hold and press, which an author may replace. */
export const STANDING_COLORS: Readonly<Record<IStandingFittings.Colored, string>> = {
  rail: "#bfc8ce",
  straps: "#2d343a",
  housing: "#e5b229",
  bezel: "#2d343a",
  button: "#c23b30",
};
