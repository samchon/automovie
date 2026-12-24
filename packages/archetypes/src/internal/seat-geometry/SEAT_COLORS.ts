import type { AutoMovieArchetypeSeat } from "../../models/furniture/AutoMovieArchetypeSeat";

/** Authored colors of a seat, which its author may replace. */
export const SEAT_COLORS: Readonly<Record<AutoMovieArchetypeSeat.Colored, string>> = {
  wood: "#a9825a",
  cloth: "#6f7f93",
  metal: "#5b5f66",
};
