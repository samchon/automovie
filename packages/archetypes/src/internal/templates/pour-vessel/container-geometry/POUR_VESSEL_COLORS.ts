import type { AutoMovieArchetypePourVessel } from "../../../../templates/props/AutoMovieArchetypePourVessel";

/** Authored color of each serving vessel; no product was matched. */
export const POUR_VESSEL_COLORS: Readonly<
  Record<AutoMovieArchetypePourVessel.Kind, Readonly<Record<AutoMovieArchetypePourVessel.Colored, string>>>
> = {
  cup: { vessel: "#ece2c9" },
  pitcher: { vessel: "#7ca396" },
};
