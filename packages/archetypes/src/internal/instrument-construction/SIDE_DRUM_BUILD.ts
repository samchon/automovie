import type { AutoMovieArchetypeSideDrum } from "../../models/music/AutoMovieArchetypeSideDrum";

/** The build of a side drum. All of it is authored: none was measured. */
export const SIDE_DRUM_BUILD: AutoMovieArchetypeSideDrum.IBuild = {
  shell: 0.02,
  skin: 0.004,
  hoop: { wide: 1.05, height: 0.12, proud: 0.02 },
  rods: { count: 8, thick: 0.014, lug: { wide: 0.04, high: 0.25 } },
  snares: { count: 12, long: 0.9, wide: 0.22, thick: 0.004 },
  paint: {
    chrome: "#b9bcc2",
    shell: "#8b1a1a",
    skin: "#ece8dc",
    snares: "#d8dbe0",
  },
};
