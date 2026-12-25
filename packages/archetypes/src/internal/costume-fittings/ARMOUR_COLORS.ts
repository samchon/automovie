import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";

/** Authored colors of a piece of armour, which its author may replace. */
export const ARMOUR_COLORS: Readonly<
  Record<AutoMovieArchetypeArmour.Colored, string>
> = {
  plate: "#8f979e",
  mail: "#6f757b",
  padding: "#8a7a62",
};
