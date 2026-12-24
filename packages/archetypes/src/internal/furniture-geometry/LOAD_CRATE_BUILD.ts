import type { AutoMovieArchetypeLoad } from "../../models/furniture/AutoMovieArchetypeLoad";

/** A crate's boards, grip holes and colour where the author states none: all authored. */
export const LOAD_CRATE_BUILD: Readonly<AutoMovieArchetypeLoad.ICrateBuild> = {
  wall: 0.012,
  hole: { width: 0.12, height: 0.035, drop: 0.03 },
  color: "#8a8f96",
};
