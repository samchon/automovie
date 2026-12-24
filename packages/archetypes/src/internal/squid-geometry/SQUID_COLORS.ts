import type { AutoMovieArchetypeSquid } from "../../models/animals/aquatic/AutoMovieArchetypeSquid";

/** Authored colors of the squid, which its author may replace. */
export const SQUID_COLORS: Readonly<
  Record<AutoMovieArchetypeSquid.Colored, string>
> = {
  body: "#c98f86",
  limbs: "#c98f86",
  eyes: "#1d1a1c",
};
