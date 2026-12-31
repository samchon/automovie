import type { AutoMovieArchetypeWheelchair } from "../../../../templates/vehicles/AutoMovieArchetypeWheelchair";

/** Authored colors of a chair's parts, which its author may replace. */
export const WHEELCHAIR_COLORS: Readonly<Record<AutoMovieArchetypeWheelchair.Colored, string>> = {
  cloth: "#2f3a48",
  frame: "#55595f",
  alloy: "#b9bcc0",
  lever: "#c9ced3",
  axle: "#8a8d91",
  rubber: "#22262b",
  plastic: "#22262b",
};
