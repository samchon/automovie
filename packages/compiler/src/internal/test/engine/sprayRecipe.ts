import type { IAutoMovieEffectRecipe } from "@automovie/interface";

/** A fresh spray with one particle at the beginning of its first step. */
export function sprayRecipe(): IAutoMovieEffectRecipe {
  return {
    id: "spray",
    kind: "spray",
    seed: 1,
    emission: { rate: 0, burst: 1, duration: 1 / 120 },
    particle: {
      lifetime: { min: 1, max: 1 },
      size: { min: 0.02, max: 0.03 },
      color: "#335577",
      opacity: { min: 0.8, max: 0.8, fade: { points: [{ source: 0, output: 1 }] } },
    },
    motion: { wind: { x: 0, y: 0, z: 0 }, rise: 0, turbulence: 0 },
    budget: { maxParticles: 128 },
    blend: "alpha",
  };
}
