import type { AutoMovieArchetypeSurfboard } from "../../../templates/sport/equipment/AutoMovieArchetypeSurfboard";

export const SURFBOARD_MODELS: Readonly<Record<AutoMovieArchetypeSurfboard.Model, Readonly<Partial<Record<AutoMovieArchetypeSurfboard.Dimension, number>>>>> = {
  "5'10": { length: 70 * 0.0254, width: 18.75 * 0.0254, thickness: 2.36 * 0.0254 },
  "6'0": { length: 72 * 0.0254, width: 19.18 * 0.0254, thickness: 2.4 * 0.0254 },
  "6'2": { length: 74 * 0.0254, width: 19.5 * 0.0254, thickness: 2.5 * 0.0254 },
  specimen: {},
};
