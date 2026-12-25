import type { AutoMovieArchetypeSideDrum } from "../../models/music/AutoMovieArchetypeSideDrum";

/** The build of a side drum. The sizes are estimates that an author can state over. */
export const SIDE_DRUM_BUILD: AutoMovieArchetypeSideDrum.IBuild = {
  shell: 0.02,
  skin: 0.004,
  hoop: { wide: 1.05, height: 0.12, proud: 0.02 },
  rods: { count: 8, thick: 0.014, lug: { wide: 0.04, high: 0.25 } },
  snares: { count: 12, long: 0.9, wide: 0.22, thick: 0.004 },
};
