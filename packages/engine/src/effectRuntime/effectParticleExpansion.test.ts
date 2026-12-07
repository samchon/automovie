import assert from "node:assert/strict";
import { nclose, throwsError } from "@automovie/config";
import type { IAutoMovieCompiledEffect, IAutoMovieEffectRecipe, IAutoMovieEffectSample, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";
import { AutoMovieEngineEffect } from "./AutoMovieEngineEffect";
import { filmEffectRecipe } from "../internal/test/engine/filmEffectRecipe";

describe("AutoMovieEngineEffect particle expansion", (): void => {
  /**
   * A localized effect can widen by individual particle age and stop growing at
   * landing.
   *
   * Scenarios:
   *
   * 1. Grow staggered particles from their initial extent, independent of seek
   *    order.
   * 2. Keep an omitted endpoint at its seeded extent and stop a retained stain's
   *    growth at landing.
   * 3. Admit the lower and upper endpoints and refuse illegal sizes at
   *    materialization.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify seeded particle size, staggered age growth, stopped stain growth, replay and admitted endpoint limits.
   * @evidence contracts/development/testing.md#behavioral-verification The test materializes localized effects and samples their actual particles at different ages and in varying seek order. It contrasts omitted and explicit expansion endpoints and probes refused sizes at the materializer.
   * @evidence contracts/development/testing.md#independent-expectations The fixture onset and age difference imply different sizes for staggered particles. The seeded fixed size is 0.1 without an endpoint. A landed stain holds its authored 0.4 extent at both queried times, independently of subsequent elapsed time.
   */
  test("A localized effect can widen by individual particle age and stop growing at landing", (): void => {
    const origin: IAutoMovieVector3 = { x: 0, y: 0.5, z: 0 };
    function compile(
      end?: number,
      ballistic: boolean = false,
    ): IAutoMovieCompiledEffect {
      const recipe: IAutoMovieEffectRecipe = filmEffectRecipe();
      recipe.emission = { rate: 2, burst: 1, duration: 1 };
      recipe.particle.lifetime = { min: 1, max: 1 };
      recipe.particle.size = {
        min: 0.1,
        max: 0.1,
        ...(end === undefined ? {} : { end }),
      };
      recipe.motion = {
        wind: { x: 0, y: 0, z: 0 },
        rise: ballistic ? -1 : 1,
        turbulence: 0,
        ...(ballistic
          ? {
              ballistic: {
                gravity: 0,
                floor: 0,
                retainStains: true,
                stainSizeMultiplier: 2,
              },
            }
          : {}),
      };
      const [effect]: IAutoMovieCompiledEffect[] =
        AutoMovieEngineEffect.materializeCompiledEffects({
          type: "film",
          world: {
            effectRecipes: [recipe],
            effectZones: [
              {
                id: "outlet",
                recipe: recipe.id,
                seed: 11,
                bounds: { min: origin, max: origin },
              },
            ],
          },
          seedOwner: { production: "production", film: "film" },
          fixedStepSeconds: 0.25,
          cues: [
            {
              id: "release",
              zone: "outlet",
              start: 1,
              end: 3,
              intensity: { from: 1, to: 1 },
            },
          ],
        });
      return effect;
    }

    const expanding: IAutoMovieCompiledEffect = compile(0.3);
    const older: IAutoMovieEffectSample = AutoMovieEngineEffect.sample(
      expanding,
      1.75,
    );
    const halfway: IAutoMovieEffectSample = AutoMovieEngineEffect.sample(
      expanding,
      1.5,
    );
    assert.ok(older.particles.length === 2 &&
        halfway.particles.length === 2 &&
        nclose(older.particles[0].size, 0.25) &&
        nclose(older.particles[1].size, 0.15) &&
        nclose(halfway.particles[0].size, 0.2) &&
        nclose(halfway.particles[1].size, 0.1), "different birth times produce different extents at one seek");

    const fixed: IAutoMovieCompiledEffect = compile();
    const stain: IAutoMovieCompiledEffect = compile(0.3, true);
    assert.ok(nclose(AutoMovieEngineEffect.sample(fixed, 1.75).particles[0].size, 0.1) &&
        nclose(AutoMovieEngineEffect.sample(stain, 1.5).particles[0].size, 0.4) &&
        nclose(AutoMovieEngineEffect.sample(stain, 2.25).particles[0].size, 0.4), "legacy extent stays fixed and the retained stain keeps its landing extent");

    const endpoints: readonly [number, number][] = [
      [0.1, 0.1],
      [20, 10.05],
    ];
    for (const [end, halfwaySize] of endpoints)
      assert.ok(nclose(
          AutoMovieEngineEffect.sample(compile(end), 1.5).particles[0].size,
          halfwaySize,
        ), `endpoint ${end} m is accepted and used at half life`);
    for (const invalid of [0.09, 20.01, Infinity])
      assert.ok(throwsError((): void => {
          compile(invalid);
        }, "Invalid effect final particle extent"), `final extent ${invalid} fails materialization`);
  });
});
