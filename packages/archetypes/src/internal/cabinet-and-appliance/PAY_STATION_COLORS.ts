import type { AutoMovieArchetypePayStation } from "../../models/architecture/structure/AutoMovieArchetypePayStation";

/** Authored colors of a pay station; none was matched to a product. */
export const PAY_STATION_COLORS: Readonly<
  Record<AutoMovieArchetypePayStation.Colored, string>
> = {
  cabinet: "#2b5797",
  display: "#26332c",
  button: "#c9ccd0",
};
