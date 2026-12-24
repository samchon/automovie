import type { AutoMovieArchetypeServingTray } from "../../models/props/household/AutoMovieArchetypeServingTray";

/**
 * Each serving tray whole, width x depth x height:
 * SMÖRLING 36 x 20 x 3, GRILLTIDER 40 x 30 x 2 and SMULA 52 x 35 x 3 cm
 * (https://www.ikea.com/gb/en/p/smoerling-serving-tray-set-of-2-beech-10570660/,
 * https://www.ikea.com/gb/en/p/grilltider-serving-tray-stainless-steel-40615153/,
 * https://www.ikea.com/gb/en/p/smula-tray-transparent-40041131/).
 */
export const TRAY_MODELS: Readonly<
  Record<
    Exclude<AutoMovieArchetypeServingTray.Model, "specimen">,
    AutoMovieArchetypeServingTray.Figures
  >
> = {
  smorling: { width: 0.36, depth: 0.2, height: 0.03 },
  grilltider: { width: 0.4, depth: 0.3, height: 0.02 },
  smula: { width: 0.52, depth: 0.35, height: 0.03 },
};
