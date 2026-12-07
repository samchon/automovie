import assert from "node:assert/strict";
import type { IAutoMovieCompiledEffect, IAutoMovieEffectRecipe, IAutoMovieEffectSample } from "@automovie/interface";
import { describe, test } from "vitest";
import { AutoMovieEngineEffect } from "./AutoMovieEngineEffect";
import { PhysicalTolerance } from "../internal/test/engine/PhysicalTolerance";

describe("AutoMovieEngineEffect compiled particle retention", (): void => {
  /**
   * Retention cannot resurrect a particle after its declared lifetime.
   *
   * Scenarios:
   *
   * 1. A stain formed before expiry remains on later seeks.
   * 2. Landing at or after expiry produces no later stain.
   * 3. Random read order preserves the complete lifecycle.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Explains that stain retention begins only when the particle lands before expiry and is stable under random seeks.
   * @evidence contracts/development/testing.md#behavioral-verification Materializes one ballistic cue for each of three fixed elevations, then samples early, after expiry and out of chronological order.
   * @evidence contracts/development/testing.md#independent-expectations The independent free-fall time √(2h/9.81) puts landings before, at or after the 1 s lifetime. Only the first gives a persistent floor sample.
   */
  test("retention cannot resurrect a particle after its declared lifetime", (): void => {
    for (const height of [0.1, 9.81 / 2, 100]) {
      const recipe: IAutoMovieEffectRecipe = {
        id: "lifecycle",
        kind: "spray",
        seed: 1,
        emission: { rate: 0, burst: 1, duration: 0.1 },
        particle: {
          lifetime: { min: 1, max: 1 },
          size: { min: 0.01, max: 0.01 },
          color: "#335577",
          opacity: { min: 1, max: 1, envelope: "constant" },
        },
        motion: {
          wind: { x: 0, y: 0, z: 0 },
          rise: 0,
          turbulence: 0,
          ballistic: { gravity: 9.81, floor: 0, retainStains: true },
        },
        budget: { maxParticles: 1, lodDistance: 100 },
        blend: "alpha",
      };
      const effect: IAutoMovieCompiledEffect =
        AutoMovieEngineEffect.materializeCompiledEffects({
          type: "film",
          world: {
            effectRecipes: [recipe],
            effectZones: [
              {
                id: recipe.id,
                recipe: recipe.id,
                seed: 1,
                bounds: {
                  min: { x: 0, y: height, z: 0 },
                  max: { x: 0, y: height, z: 0 },
                },
              },
            ],
          },
          seedOwner: { production: "independent-lifecycle", film: "surface" },
          fixedStepSeconds: 1 / 120,
          cues: [
            {
              id: "lifecycle",
              zone: recipe.id,
              start: 0,
              end: 10,
              intensity: { from: 1, to: 1 },
            },
          ],
        })[0]!;
      const sample = AutoMovieEngineEffect.prepareSample(effect);
      const late: IAutoMovieEffectSample = sample(8);
      const landedLive: boolean = Math.sqrt((2 * height) / 9.81) < 1;
      assert.deepEqual(late.particles.length, landedLive ? 1 : 0, "only a live landing can retain a stain");
      if (landedLive)
        assert.ok(Math.abs(late.particles[0]!.position.y) < PhysicalTolerance.ROUNDING, "retained stain stays at its declared floor");
      assert.deepEqual(sample(0.1).particles.length, 1, "live airborne sample is present before expiry");
      if (!landedLive)
        assert.deepEqual(sample(2).particles.length, 0, "expired airborne sample remains absent");
      sample(0.5);
      assert.deepEqual(JSON.stringify(sample(8)), JSON.stringify(late), "late lifecycle is seek-order independent");
    }
  });
});
