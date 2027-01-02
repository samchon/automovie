import type { AutoMovieArchetypeSkateboard } from "../../../templates/sport/equipment/AutoMovieArchetypeSkateboard";

export const SKATEBOARD_MODELS: Readonly<Record<Exclude<AutoMovieArchetypeSkateboard.Model, "specimen">, Readonly<Partial<Record<AutoMovieArchetypeSkateboard.Dimension, number>>>>> = {
  "7.75x31.75": { width: 7.75 * 0.0254, length: 31.75 * 0.0254, wheelbase: 14 * 0.0254 },
  "8.5x33.5": { width: 8.5 * 0.0254, length: 33.5 * 0.0254, wheelbase: 15 * 0.0254 },
};
