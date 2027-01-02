import type { AutoMovieArchetypeRunnerSled } from "../../../templates/sport/equipment/AutoMovieArchetypeRunnerSled";

export const RUNNER_SLED_MODELS: Readonly<Record<Exclude<AutoMovieArchetypeRunnerSled.Model, "specimen">, Readonly<Record<AutoMovieArchetypeRunnerSled.Listed, number>>>> = {
  flexibleFlyer54: { length: 54 * 0.0254, width: 20.5 * 0.0254, height: 6.5 * 0.0254, mass: 13 * 0.45359237 },
  flexibleFlyer48: { length: 48 * 0.0254, width: 20.5 * 0.0254, height: 6.5 * 0.0254, mass: 12 * 0.45359237 },
  flexibleFlyer60: { length: 60 * 0.0254, width: 20.5 * 0.0254, height: 6.5 * 0.0254, mass: 14 * 0.45359237 },
};
