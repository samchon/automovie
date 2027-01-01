import type { AutoMovieArchetypeServingTray } from "../../../templates/props/AutoMovieArchetypeServingTray";

export const SERVING_TRAY_MODELS: Readonly<Record<Exclude<AutoMovieArchetypeServingTray.Model, "specimen">, AutoMovieArchetypeServingTray.Figures>> = {
  smorling: { width: 0.36, depth: 0.2, height: 0.03 },
  grilltider: { width: 0.4, depth: 0.3, height: 0.02 },
  smula: { width: 0.52, depth: 0.35, height: 0.03 },
};
