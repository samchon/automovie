import type { AutoMovieArchetypeFloorCushion } from "../../models/furniture/AutoMovieArchetypeFloorCushion";

/** The colors of each cushion where the author states none. Authored. */
export const FLOOR_CUSHION_COLORS: Readonly<
  Record<
    AutoMovieArchetypeFloorCushion.Kind,
    Readonly<Record<AutoMovieArchetypeFloorCushion.Colored, string>>
  >
> = {
  zabuton: { cover: "#5b4a7d", handle: "#5b4a7d" },
  pouf: { cover: "#b5764a", handle: "#8a5433" },
  beanBag: { cover: "#3f6f8f", handle: "#2c5068" },
};
