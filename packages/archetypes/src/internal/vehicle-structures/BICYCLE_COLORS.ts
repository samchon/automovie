import type { AutoMovieArchetypeBicycle } from "../../models/vehicles/land/AutoMovieArchetypeBicycle";

/** Authored colors of a bicycle, which its author may replace. */
export const BICYCLE_COLORS: Readonly<
  Record<AutoMovieArchetypeBicycle.Colored, string>
> = {
  frame: "#b8412f",
  metal: "#8a8d91",
  handlebar: "#55595f",
  spokes: "#c9ced3",
  chain: "#6d7176",
  tyres: "#22262b",
  saddle: "#22262b",
  pedals: "#22262b",
};
