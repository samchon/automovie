import type { AutoMovieArchetypeVacuumCleaner } from "../../models/props/household/AutoMovieArchetypeVacuumCleaner";

/** Authored colors of a cleaner; none was matched to a product. */
export const VACUUM_CLEANER_COLORS: Readonly<
  Record<AutoMovieArchetypeVacuumCleaner.Colored, string>
> = {
  body: "#8c2f39",
  dark: "#24272c",
  metal: "#aeb4bb",
  trigger: "#d8d8da",
};
