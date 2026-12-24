import type { AutoMovieArchetypeCanoePaddle } from "../../models/vehicles/water/AutoMovieArchetypeCanoePaddle";

/** Authored colors of a canoe paddle, which its author may replace. */
export const CANOE_PADDLE_COLORS: Readonly<
  Record<AutoMovieArchetypeCanoePaddle.Colored, string>
> = {
  shaft: "#b7854d",
  blade: "#b7854d",
  grip: "#5d3c25",
};
