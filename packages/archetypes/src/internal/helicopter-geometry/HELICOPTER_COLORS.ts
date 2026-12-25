import type { AutoMovieArchetypeHelicopter } from "../../models/vehicles/air/AutoMovieArchetypeHelicopter";

/** Authored colors of a helicopter, which its author may replace. */
export const HELICOPTER_COLORS: Readonly<Record<AutoMovieArchetypeHelicopter.Colored, string>> = {
  body: "#efeee9",
  trim: "#8e8f8b",
  blades: "#34363a",
  glass: "#a9c4d6",
  seats: "#7d7468",
  controls: "#26282b",
};
