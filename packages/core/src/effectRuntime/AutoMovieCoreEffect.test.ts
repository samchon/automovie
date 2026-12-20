import assert from "node:assert/strict";
import { nclose, throwsError } from "@automovie/config";
import { IAutoMovieCompiledEffect, type IAutoMovieContactReceipt, type IAutoMovieEffectRecipe, type IAutoMovieEffectSample, IAutoMovieShotContract, IAutoMovieShotEffectCue, type IAutoMovieVector3, IAutoMovieWorldDesign, IAutoMovieWorldEffectZone } from "@automovie/interface";
import { describe, test } from "vitest";
import { filmEffectRecipe } from "../internal/test/engine/filmEffectRecipe";
import { filmEffectWorld } from "../internal/test/engine/filmEffectWorld";
import { filmEffectZone } from "../internal/test/engine/filmEffectZone";
import { nodeCanonicalDigest } from "../internal/test/engine/nodeCanonicalDigest";
import { PhysicalTolerance } from "../internal/test/engine/PhysicalTolerance";
import { shotContractFixture } from "../internal/test/engine/shotContractFixture";
import { AutoMovieCoreEffect } from "./AutoMovieCoreEffect";

describe("AutoMovieCoreEffect compiled streams", (): void => {
  /**
   * Effect streams preserve their owner protocol, ordered cue identity and
   * independent input data.
   *
   * Scenarios:
   *
   * 1. Materialize sorted cues, skip unresolved zones/recipes and preserve optional
   *    events.
   * 2. Check shot/film domain-separated seeds, canonical digests and requested
   *    clocks.
   * 3. Mutate emitted bounds, recipe and intensity without changing authored inputs.
   */
  test("effect streams preserve their owner protocol, ordered cue identity and independent input data", (): void => {
    const contract: IAutoMovieShotContract = shotContractFixture("shot-1");
    const world: IAutoMovieWorldDesign = {
      ...filmEffectWorld(),
      effectZones: [
        filmEffectZone("yard"),
        filmEffectZone("gate", "fog-recipe", 5),
        filmEffectZone("ruin", "missing-recipe", 9),
      ],
    };
    const cues: IAutoMovieShotEffectCue[] = [
      { id: "b", zone: "gate", start: 1, end: 2, intensity: { from: 0, to: 1 } },
      {
        id: "a",
        zone: "yard",
        start: 0,
        end: 1,
        intensity: { from: 1, to: 0.5 },
        event: "door-opens",
      },
      {
        id: "lost",
        zone: "moat",
        start: 0,
        end: 1,
        intensity: { from: 1, to: 1 },
      },
      {
        id: "orphan",
        zone: "ruin",
        start: 0,
        end: 1,
        intensity: { from: 1, to: 1 },
      },
    ];

    const shot: IAutoMovieCompiledEffect[] =
      AutoMovieCoreEffect.materializeCompiledEffects({
        type: "shot",
        world,
        contract,
        fixedStepSeconds: 1 / 30,
        cues,
      });
    assert.deepEqual(shot.map(
        (
          stream: IAutoMovieCompiledEffect,
        ): {
          id: string;
          zone: string;
          kind: IAutoMovieCompiledEffect["kind"];
          event: string | null;
          window: number[];
          step: number;
        } => ({
          id: stream.id,
          zone: stream.zone,
          kind: stream.kind,
          event: stream.event ?? null,
          window: [stream.start, stream.end],
          step: stream.fixedStepDuration,
        }),
      ), [
        {
          id: "a",
          zone: "yard",
          kind: "fog",
          event: "door-opens",
          window: [0, 1],
          step: 1 / 30,
        },
        {
          id: "b",
          zone: "gate",
          kind: "fog",
          event: null,
          window: [1, 2],
          step: 1 / 30,
        },
      ], "shot streams are ordered, filtered, and carry their event");
    function zoneSeed(id: string): number {
      return world.effectZones.find(
        (zone: IAutoMovieWorldEffectZone): boolean => zone.id === id,
      )!.seed;
    }
    assert.deepEqual(shot.map((stream: IAutoMovieCompiledEffect): (string | number)[] => [
        stream.seed,
        stream.digest,
      ]), shot.map((stream: IAutoMovieCompiledEffect): (string | number)[] => [
        Number.parseInt(
          nodeCanonicalDigest({
            protocol: "automovie.effect-stream.v1",
            shot: "shot-1",
            cue: stream.id,
            recipeSeed: 7,
            zoneSeed: zoneSeed(stream.zone),
          }).slice(7, 20),
          16,
        ),
        nodeCanonicalDigest({ ...stream, digest: undefined }),
      ]), "shot seeds and digests follow the shot stream protocol");
    shot[0]!.bounds.min.x = 99;
    shot[0]!.recipe.seed = 99;
    shot[0]!.intensity.from = 99;
    assert.deepEqual([
        world.effectZones[0]!.bounds.min.x,
        world.effectRecipes[0]!.seed,
        cues[1]!.intensity.from,
      ], [-1, 7, 1], "emitted data does not alias the authored world or cue");

    const owner: { production: string; film: string } = {
      production: "p",
      film: "f",
    };
    const film: IAutoMovieCompiledEffect =
      AutoMovieCoreEffect.materializeCompiledEffects({
        type: "film",
        world,
        seedOwner: owner,
        fixedStepSeconds: 0.125,
        cues: [cues[1]!],
      })[0]!;
    assert.deepEqual([film.seed, film.fixedStepDuration, film.digest], [
        Number.parseInt(
          nodeCanonicalDigest({
            protocol: "automovie.film-effect-seed.v1",
            owner,
            cue: "a",
            recipe: filmEffectRecipe(),
            zone: filmEffectZone("yard"),
          }).slice(7, 20),
          16,
        ),
        0.125,
        nodeCanonicalDigest({ ...film, digest: undefined }),
      ], "film streams follow the film seed protocol and the supplied step");
    assert.deepEqual(film.seed === shot[0]!.seed, false, "owners separate seeds");
  });
});

describe("AutoMovieCoreEffect particle expansion", (): void => {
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
        AutoMovieCoreEffect.materializeCompiledEffects({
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
    const older: IAutoMovieEffectSample = AutoMovieCoreEffect.sample(
      expanding,
      1.75,
    );
    const halfway: IAutoMovieEffectSample = AutoMovieCoreEffect.sample(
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
    assert.ok(nclose(AutoMovieCoreEffect.sample(fixed, 1.75).particles[0].size, 0.1) &&
        nclose(AutoMovieCoreEffect.sample(stain, 1.5).particles[0].size, 0.4) &&
        nclose(AutoMovieCoreEffect.sample(stain, 2.25).particles[0].size, 0.4), "legacy extent stays fixed and the retained stain keeps its landing extent");

    const endpoints: readonly [number, number][] = [
      [0.1, 0.1],
      [20, 10.05],
    ];
    for (const [end, halfwaySize] of endpoints)
      assert.ok(nclose(
          AutoMovieCoreEffect.sample(compile(end), 1.5).particles[0].size,
          halfwaySize,
        ), `endpoint ${end} m is accepted and used at half life`);
    for (const invalid of [0.09, 20.01, Infinity])
      assert.ok(throwsError((): void => {
          compile(invalid);
        }, "Invalid effect final particle extent"), `final extent ${invalid} fails materialization`);
  });
});

describe("AutoMovieCoreEffect off-step cue bounds", (): void => {
  /**
   * A cue whose bounds fall between its simulation steps is active from its
   * authored start and not past its end.
   *
   * Scenarios:
   *
   * 1. Sample a 0.04 to 0.12 s cue on a 0.1 s step at the 24 fps frame seconds
   *    around it.
   * 2. Read the first active frame's time and its opening burst.
   */
  test("a cue whose bounds fall between its simulation steps is active from its authored start and not past its end", (): void => {
    const flash: IAutoMovieCompiledEffect =
      AutoMovieCoreEffect.materializeCompiledEffects({
        type: "shot",
        world: filmEffectWorld(),
        contract: shotContractFixture("w"),
        fixedStepSeconds: 0.1,
        cues: [
          {
            id: "flash",
            zone: "yard",
            start: 0.04,
            end: 0.12,
            intensity: { from: 1, to: 1 },
          },
        ],
      })[0]!;
    const samples: IAutoMovieEffectSample[] = [0, 1, 2, 3].map(
      (source: number): IAutoMovieEffectSample =>
        AutoMovieCoreEffect.sample(flash, source / 24),
    );
    assert.deepEqual(samples.map((sample: IAutoMovieEffectSample): boolean => sample.active), [false, true, true, false], "simulation rounding neither drops the first owned frame nor extends the cue");
    assert.ok(nclose(samples[1]!.time, 0.04) && samples[1]!.particles.length === 2, "the first owned frame samples the opening burst at the authored start");
  });
});

describe("AutoMovieCoreEffect compiled impact sprays", (): void => {
  /**
   * A three-dimensional spray keeps its declared visible opacity, lands as
   * enlarged persistent stains and rejects malformed transport.
   */
  test("A three-dimensional spray keeps its declared visible opacity, lands as enlarged persistent stains and rejects malformed transport", (): void => {
    const receipt: IAutoMovieContactReceipt = {
      id: "controlled-surface",
      source: "solver",
      start: 1,
      end: 1,
      a: { body: "tool", bone: "root", shape: "surface", material: "solid" },
      b: { body: "panel", bone: "root", shape: "surface", material: "coating" },
      point: { x: 0, y: 1, z: 0 },
      normal: { x: -1, y: 0, z: 0 },
      impulse: 1,
      separation: -0.01,
      compression: 0.01,
    };
    const streams: IAutoMovieCompiledEffect[] = [
      false,
      true,
    ].flatMap(
      (retainStains: boolean): IAutoMovieCompiledEffect[] => {
        const recipe: IAutoMovieEffectRecipe = {
          id: retainStains ? "settling-coating" : "evaporating-spray",
          kind: "spray",
          seed: 1,
          emission: { rate: 0, burst: 40, duration: 1 / 120 },
          particle: {
            lifetime: { min: 1, max: 1 },
            size: { min: 0.02, max: 0.03 },
            color: "#335577",
            opacity: { min: 0.8, max: 0.8, envelope: "constant" },
          },
          motion: {
            wind: { x: -2, y: 0, z: 0 },
            rise: 1,
            turbulence: 0.5,
            ballistic: {
              gravity: 9.81,
              floor: 0.002,
              retainStains,
              velocitySpread: { x: 0, y: 0.8, z: 0 },
              stainSizeMultiplier: 2.3,
            },
          },
          budget: { maxParticles: 64, lodDistance: 100 },
          blend: "alpha",
        };
        return AutoMovieCoreEffect.materializeCompiledEffects({
          type: "film",
          world: {
            effectRecipes: [recipe],
            effectZones: [{
              id: receipt.id,
              recipe: recipe.id,
              seed: 1,
              bounds: { min: receipt.point, max: receipt.point },
            }],
          },
          seedOwner: { production: "spray", film: "impact" },
          fixedStepSeconds: 1 / 120,
          cues: [{
            id: recipe.id,
            zone: receipt.id,
            start: receipt.start,
            end: 30,
            intensity: { from: 1, to: 1 },
          }],
        });
      },
    );
    const findings: string[] = [];
    for (const stream of streams) {
      const early: IAutoMovieEffectSample = AutoMovieCoreEffect.sample(
        stream,
        1.2,
      );
      const heights: number[] = early.particles.map(
        (particle: (typeof early.particles)[number]): number =>
          particle.position.y,
      );
      if (Math.max(...heights) - Math.min(...heights) < 0.1)
        findings.push(`${stream.id}: flat spray`);
      if (
        !early.particles.every(
          (particle: (typeof early.particles)[number]): boolean =>
            particle.opacity === stream.recipe.particle.opacity.min,
        )
      )
        findings.push(
          `${stream.id}: opacity differs from declared constant envelope`,
        );
      const late: IAutoMovieEffectSample = AutoMovieCoreEffect.sample(
        stream,
        20,
      );
      if (stream.recipe.motion.ballistic!.retainStains) {
        if (
          late.particles.length !== stream.recipe.emission.burst ||
          !late.particles.every(
            (particle: (typeof late.particles)[number]): boolean =>
              particle.position.y === 0.002 &&
              particle.normal?.y === 1 &&
              particle.size >= stream.recipe.particle.size.min * 2.3 &&
              particle.size <= stream.recipe.particle.size.max * 2.3,
          )
        )
          findings.push(`${stream.id}: missing or undersized persistent stains`);
      } else if (late.particles.length !== 0)
        findings.push(`${stream.id}: airborne spray survives its lifetime`);
    }
    assert.equal(streams.length, 2);
    const source: IAutoMovieCompiledEffect = streams[0]!;
    const invalid: ((recipe: IAutoMovieEffectRecipe) => void)[] = [
      (recipe: IAutoMovieEffectRecipe): void => {
        recipe.motion.ballistic!.gravity = -1;
      },
      (recipe: IAutoMovieEffectRecipe): void => {
        recipe.motion.ballistic!.stainSizeMultiplier = 0;
      },
    ];
    for (const [index, change] of invalid.entries()) {
      const recipe: IAutoMovieEffectRecipe = structuredClone(source.recipe);
      change(recipe);
      let refused: boolean = false;
      try {
        AutoMovieCoreEffect.admitEffectTransport(recipe);
      } catch (error: unknown) {
        // Only the transport's own refusal counts; any other error is a crash.
        refused =
          error instanceof Error &&
          error.message === "Invalid effect ballistic transport";
      }
      if (!refused) findings.push(`invalid transport ${index} not refused as invalid transport`);
    }
    assert.deepEqual(findings, [], "all measured spray, stain and refusal outcomes");
  });
});

describe("AutoMovieCoreEffect compiled particle retention", (): void => {
  /**
   * Retention cannot resurrect a particle after its declared lifetime.
   *
   * Scenarios:
   *
   * 1. A stain formed before expiry remains on later seeks.
   * 2. Landing at or after expiry produces no later stain.
   * 3. Random read order preserves the complete lifecycle.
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
        AutoMovieCoreEffect.materializeCompiledEffects({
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
      const sample = AutoMovieCoreEffect.prepareSample(effect);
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
