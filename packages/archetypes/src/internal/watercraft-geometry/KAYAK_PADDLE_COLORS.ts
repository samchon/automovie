import type { AutoMovieArchetypeKayakPaddle } from "../../models/vehicles/water/AutoMovieArchetypeKayakPaddle";

/** Authored colors of a kayak paddle, which its author may replace. */
export const KAYAK_PADDLE_COLORS: Readonly<
  Record<AutoMovieArchetypeKayakPaddle.Colored, string>
> = {
  shaft: "#353b40",
  blade: "#e3af2b",
  ferrule: "#1d2023",
};
