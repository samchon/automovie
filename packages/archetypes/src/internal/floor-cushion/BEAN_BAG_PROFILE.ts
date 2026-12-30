import type { AutoMovieArchetypeFloorCushion } from "../../models/furniture/AutoMovieArchetypeFloorCushion";

/** Estimated unloaded cover sections, from the floor through the handle seam to the seat. */
export const BEAN_BAG_PROFILE: AutoMovieArchetypeFloorCushion.IProfile = {
  below: [
    { up: 0, out: 0.8 },
    { up: 0.06, out: 0.9 },
    { up: 0.2, out: 0.98 },
  ],
  seam: { up: 0.42, out: 1 },
  above: [
    { up: 0.62, out: 0.97 },
    { up: 0.8, out: 0.88 },
    { up: 0.92, out: 0.77 },
    { up: 1, out: 0.64 },
  ],
};
