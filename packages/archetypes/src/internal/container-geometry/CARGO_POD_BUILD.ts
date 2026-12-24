import type { AutoMovieArchetypeCargoPod } from "../../models/props/container/AutoMovieArchetypeCargoPod";

/** The build of a cargo pod, which is fictional and has no source. */
export const CARGO_POD_BUILD: AutoMovieArchetypeCargoPod.IBuild = {
  base: 0.24,
  cap: 0.28,
  baseWidth: 0.76,
  capWidth: 0.7,
  wall: 0.06,
  floor: 0.2,
  roof: 0.2,
  opening: 110,
  handle: {
    thickness: 0.014,
    length: 0.4,
    standoff: 0.04,
    closest: 0.13,
    inset: 0.1,
    posts: 0.8,
  },
  baseColor: "#313c49",
  shellColor: "#518287",
  capColor: "#d4dbd8",
};
