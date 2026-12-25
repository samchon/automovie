import type { AutoMovieArchetypeSafe } from "../../models/furniture/AutoMovieArchetypeSafe";

/** Authored colors of a safe, which its author may replace. */
export const SAFE_COLORS: Readonly<
  Record<AutoMovieArchetypeSafe.Colored, string>
> = {
  body: "#2f3236",
  door: "#3a3e43",
  fittings: "#a9adb3",
};
