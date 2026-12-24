import type { AutoMovieArchetypeFloorHazardPatch } from "../../models/architecture/structure/AutoMovieArchetypeFloorHazardPatch";

/** The look of each water where the author states none. Authored. */
export const FLOOR_WATER_LOOKS: Readonly<
  Record<
    AutoMovieArchetypeFloorHazardPatch.Water,
    Readonly<AutoMovieArchetypeFloorHazardPatch.IWaterLook>
  >
> = {
  puddle: { color: "#5f7384", opacity: 0.6, roughness: 0.05 },
  wetFloorPatch: { color: "#a9bac6", opacity: 0.6, roughness: 0.05 },
};
