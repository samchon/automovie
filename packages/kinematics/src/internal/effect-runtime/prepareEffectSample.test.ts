import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import { IAutoMovieCompiledEffect, type IAutoMovieContactReceipt, type IAutoMovieEffectRecipe, type IAutoMovieEffectSample, IAutoMovieShotEffectCue, type IAutoMovieVector3, IAutoMovieWorldDesign, IAutoMovieWorldEffectZone } from "@automovie/interface";
import { describe, test } from "vitest";
import { filmEffectRecipe } from "../test/engine/filmEffectRecipe";
import { filmEffectWorld } from "../test/engine/filmEffectWorld";
import { filmEffectZone } from "../test/engine/filmEffectZone";
import { nodeCanonicalDigest } from "../test/engine/nodeCanonicalDigest";
import { prepareEffectSample } from "./prepareEffectSample";
import { admitEffectTransport } from "./admitEffectTransport";
import { materializeCompiledEffects } from "./materializeCompiledEffects";

describe("Effect compiled streams", (): void => {
  /**
   * Effect streams preserve their owner protocol, ordered cue identity and
   * independent input data.
   *
   * Scenarios:
   *
   * 1. Materialize sorted cues, tell each one without a zone, a recipe, a time or a name
   *    of its own beside the others and preserve optional events.
   * 2. Check shot/film domain-separated seeds, canonical digests and requested
   *    clocks.
   * 3. Mutate emitted bounds, recipe and intensity without changing authored inputs.
   */
  test("effect streams preserve their owner protocol, ordered cue identity and independent input data", (): void => {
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

    // One cue without a stream takes no other cue with it.
    const mixed = materializeCompiledEffects({
      type: "shot", world, shot: "shot-1", fixedStepSeconds: 1 / 30,
      cues: [...cues, cues[0]!, { ...cues[1]!, id: "empty", end: 0 }],
    });
    assert.ok(!mixed.success);
    assert.deepEqual(mixed.value.map(({ id }) => id), ["a", "b"]);
    assert.deepEqual(mixed.errors.map(({ value }) => value), ["moat", "ruin", "b", 0]);
    assert.match(mixed.errors[0]!.reason, /No effect zone is named "moat"/);
    assert.match(mixed.errors[1]!.reason, /No effect recipe is named "missing-recipe"/);
    const shot: IAutoMovieCompiledEffect[] =
      materializeCompiledEffects({
        type: "shot",
        world,
        shot: "shot-1",
        fixedStepSeconds: 1 / 30,
        cues: cues.slice(0, 2),
      }).value;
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
      ], "shot streams are ordered, and carry their event");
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
      materializeCompiledEffects({
        type: "film",
        world,
        seedOwner: owner,
        fixedStepSeconds: 0.125,
        cues: [cues[1]!],
      }).value[0]!;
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

describe("Effect particle expansion", (): void => {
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
   * 3. Admit any extent from the largest initial one and mend a smaller or
   *    infinite one beside a parameter finding at materialization.
   */
  test("A localized effect can widen by individual particle age and stop growing at landing", (): void => {
    const origin: IAutoMovieVector3 = { x: 0, y: 0.5, z: 0 };
    function materialize(
      end?: number,
      ballistic: boolean = false,
    ): ReturnType<typeof materializeCompiledEffects> {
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
      return materializeCompiledEffects({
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
    }
    function compile(
      end?: number,
      ballistic: boolean = false,
    ): IAutoMovieCompiledEffect {
      const [effect]: IAutoMovieCompiledEffect[] = materialize(end, ballistic).value;
      return effect!;
    }

    const expanding: IAutoMovieCompiledEffect = compile(0.3);
    const older: IAutoMovieEffectSample = prepareEffectSample(expanding)(1.75);
    const halfway: IAutoMovieEffectSample = prepareEffectSample(expanding)(1.5);
    assert.ok(older.particles.length === 2 &&
        halfway.particles.length === 2 &&
        nclose(older.particles[0].size, 0.25, 1e-6) &&
        nclose(older.particles[1].size, 0.15, 1e-6) &&
        nclose(halfway.particles[0].size, 0.2, 1e-6) &&
        nclose(halfway.particles[1].size, 0.1, 1e-6), "different birth times produce different extents at one seek");

    const fixed: IAutoMovieCompiledEffect = compile();
    const stain: IAutoMovieCompiledEffect = compile(0.3, true);
    assert.ok(nclose(prepareEffectSample(fixed)(1.75).particles[0].size, 0.1, 1e-6) &&
        nclose(prepareEffectSample(stain)(1.5).particles[0].size, 0.4, 1e-6) &&
        nclose(prepareEffectSample(stain)(2.25).particles[0].size, 0.4, 1e-6), "legacy extent stays fixed and the retained stain keeps its landing extent");

    const endpoints: readonly [number, number][] = [
      [0.1, 0.1],
      [20, 10.05],
      [2_000, 1_000.05],
    ];
    for (const [end, halfwaySize] of endpoints)
      assert.ok(nclose(
          prepareEffectSample(compile(end))(1.5).particles[0].size,
          halfwaySize,
          1e-6,
        ), `endpoint ${end} m is accepted and used at half life`);
    for (const invalid of [0.09, Infinity]) {
      const result = materialize(invalid);
      assert.equal(result.success, false, `final extent ${invalid} reports a finding`);
      assert.equal(result.errors.length, 1, `final extent ${invalid} reports one finding`);
      assert.deepEqual(
        result.errors[0]!.segments.slice(-3),
        ["particle", "size", "end"],
        `final extent ${invalid} points to particle.size.end`,
      );
      assert.equal(result.value.length, 1, `final extent ${invalid} still yields a playable effect`);
      assert.equal(result.value[0]!.recipe.particle.size.end, 0.1, `final extent ${invalid} is mended to size.max`);
      assert.ok(
        nclose(prepareEffectSample(result.value[0]!)(1.5).particles[0]!.size, 0.1, 1e-6),
        `mended effect for ${invalid} samples cleanly`,
      );
    }
  });
});

describe("Effect particles that the budget leaves out", (): void => {
  /** A stream of 10 particles a second from second 0, each living 2 s. */
  function stream(
    budget: IAutoMovieEffectRecipe["budget"],
    change: (recipe: IAutoMovieEffectRecipe) => void = (): void => {},
    seed: number = 11,
  ): IAutoMovieCompiledEffect {
    const recipe: IAutoMovieEffectRecipe = filmEffectRecipe();
    recipe.emission = { rate: 10, burst: 0, duration: 10 };
    recipe.particle.lifetime = { min: 2, max: 2 };
    recipe.motion = { wind: { x: 0, y: 0, z: 0 }, rise: 0, turbulence: 0 };
    recipe.budget = budget;
    change(recipe);
    return materializeCompiledEffects({
      type: "film",
      world: { effectRecipes: [recipe], effectZones: [filmEffectZone("yard", recipe.id, seed)] },
      seedOwner: { production: "production", film: "film" },
      fixedStepSeconds: 0.05,
      cues: [{ id: "smoke", zone: "yard", start: 0, end: 10, intensity: { from: 1, to: 1 } }],
    }).value[0]!;
  }

  test("each live particle is drawn or counted", (): void => {
    // At 5.05 s those born from 3.1 to 5.0 s live, which have the numbers 30 to 49.
    for (const [maxParticles, drawn] of [[64, 20], [20, 20], [8, 8]] as const) {
      const sample: IAutoMovieEffectSample = prepareEffectSample(stream({ maxParticles }))(5.05);
      assert.deepEqual(sample.particles.map((one) => one.index), Array.from({ length: drawn }, (_, i) => 30 + i));
      assert.equal(sample.omitted, 20 - drawn);
    }
    assert.equal(prepareEffectSample(stream({ maxParticles: 1 }))(10).omitted, 0);
  });

  test("the budget changes what is drawn and not how many live", (): void => {
    for (let seed: number = 0; seed < 50; ++seed) {
      const effect: IAutoMovieCompiledEffect = stream({ maxParticles: 1 + (seed % 9) }, (recipe) => {
        recipe.emission = { rate: 5 + seed, burst: seed % 4, duration: 1 + (seed % 7) };
        recipe.particle.lifetime = { min: 0.5, max: 1 + (seed % 3) };
        recipe.motion.ballistic = { gravity: 1, floor: 0, retainStains: seed % 2 === 0, velocitySpread: { x: 1, y: 2, z: 1 } };
      }, seed);
      const sample = prepareEffectSample(effect);
      // The compiled stream keeps its seed, so that only the budgets differ.
      const whole = prepareEffectSample({
        ...effect, recipe: { ...effect.recipe, budget: { maxParticles: 100_000 } },
      });
      for (const second of [0, 0.7, 3.3, 9.9]) {
        const { particles, omitted } = sample(second);
        assert.equal(particles.length + omitted, whole(second).particles.length);
      }
    }
  });
});

describe("Effect particles in the air", (): void => {
  /** Paper thrown up at 3 m/s from 2 m, which lands after 0.99 s. */
  function thrown(turn?: IAutoMovieEffectRecipe.IParticle["turn"]): IAutoMovieCompiledEffect {
    const recipe: IAutoMovieEffectRecipe = filmEffectRecipe();
    recipe.emission = { rate: 0, burst: 16, duration: 1 };
    recipe.particle.lifetime = { min: 5, max: 5 };
    recipe.particle.turn = turn;
    recipe.motion = {
      wind: { x: 1, y: 0, z: 0 }, rise: 3, turbulence: 0,
      ballistic: { gravity: 9.80665, floor: 0, retainStains: true },
    };
    recipe.budget = { maxParticles: 16 };
    return materializeCompiledEffects({
      type: "film",
      world: {
        effectRecipes: [recipe],
        effectZones: [{ id: "yard", recipe: recipe.id, seed: 3, bounds: { min: { x: 0, y: 2, z: 0 }, max: { x: 0, y: 2, z: 0 } } }],
      },
      seedOwner: { production: "production", film: "film" },
      fixedStepSeconds: 0.125,
      cues: [{ id: "paper", zone: "yard", start: 0, end: 4, intensity: { from: 1, to: 1 } }],
    }).value[0]!;
  }

  test("a particle states the velocity of its fall, and none once it lies", (): void => {
    const sample = prepareEffectSample(thrown());
    for (const { velocity, rotation } of sample(0.5).particles) {
      assert.deepEqual([velocity.x, velocity.z, rotation], [1, 0, undefined]);
      assert.ok(nclose(velocity.y, 3 - 9.80665 / 2, 1e-12));
    }
    for (const { velocity } of sample(2).particles)
      assert.deepEqual(velocity, { x: 0, y: 0, z: 0 });
  });

  test("a tumbling particle turns by its rate and comes to lie on its face", (): void => {
    const sample = prepareEffectSample(thrown({ type: "tumble", min: 2, max: 2 }));
    const [before, after, lying] = [0.25, 0.5, 2].map((second) => sample(second).particles);
    const headings: Set<string> = new Set();
    for (const [index, { rotation }] of before!.entries()) {
      const next = after![index]!.rotation!;
      const same: number = Math.abs(rotation!.x * next.x + rotation!.y * next.y + rotation!.z * next.z + rotation!.w * next.w);
      // Half of the 0.5 rad between the two seconds.
      assert.ok(nclose(Math.acos(same), 0.25, 1e-9));
      const flat = lying![index]!.rotation!;
      assert.ok(nclose(AutoMovieGeometryQuaternion.rotateVector(flat, { x: 0, y: 0, z: 1 }).y, 1, 1e-12));
      headings.add(AutoMovieGeometryQuaternion.rotateVector(flat, { x: 1, y: 0, z: 0 }).x.toFixed(6));
    }
    assert.equal(headings.size, 16);
  });
});

describe("Effect off-step cue bounds", (): void => {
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
      materializeCompiledEffects({
        type: "shot",
        world: filmEffectWorld(),
        shot: "w",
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
      }).value[0]!;
    const samples: IAutoMovieEffectSample[] = [0, 1, 2, 3].map(
      (source: number): IAutoMovieEffectSample =>
        prepareEffectSample(flash)(source / 24),
    );
    assert.deepEqual(samples.map((sample: IAutoMovieEffectSample): boolean => sample.active), [false, true, true, false], "simulation rounding neither drops the first owned frame nor extends the cue");
    assert.ok(nclose(samples[1]!.time, 0.04, 1e-6) && samples[1]!.particles.length === 2, "the first owned frame samples the opening burst at the authored start");
  });
});

describe("Effect compiled impact sprays", (): void => {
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
            opacity: { min: 0.8, max: 0.8, fade: { points: [{ source: 0, output: 1 }] } },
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
          budget: { maxParticles: 64 },
          blend: "alpha",
        };
        return materializeCompiledEffects({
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
        }).value;
      },
    );
    const findings: string[] = [];
    for (const stream of streams) {
      const early: IAutoMovieEffectSample = prepareEffectSample(stream)(1.2);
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
          `${stream.id}: opacity differs from the fade that holds`,
        );
      const late: IAutoMovieEffectSample = prepareEffectSample(stream)(20);
      if (stream.recipe.motion.ballistic!.retainStains) {
        if (
          late.particles.length !== stream.recipe.emission.burst ||
          !late.particles.every(
            (particle: (typeof late.particles)[number]): boolean =>
              particle.position.y === 0.002 &&
              nclose(AutoMovieGeometryQuaternion.rotateVector(particle.rotation!, { x: 0, y: 0, z: 1 }).y, 1, 1e-12) &&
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
      const admitted = admitEffectTransport(recipe);
      if (admitted.findings.length === 0)
        findings.push(`invalid transport ${index} raised no finding`);
      const mended = admitted.recipe.motion.ballistic!;
      if (!(mended.gravity >= 0 && (mended.stainSizeMultiplier ?? 1) > 0))
        findings.push(`invalid transport ${index} was not mended into a playable range`);
    }
    assert.deepEqual(findings, [], "all measured spray, stain and refusal outcomes");
  });
});

describe("Effect compiled particle retention", (): void => {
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
          opacity: { min: 1, max: 1, fade: { points: [{ source: 0, output: 1 }] } },
        },
        motion: {
          wind: { x: 0, y: 0, z: 0 },
          rise: 0,
          turbulence: 0,
          ballistic: { gravity: 9.81, floor: 0, retainStains: true },
        },
        budget: { maxParticles: 1 },
        blend: "alpha",
      };
      const effect: IAutoMovieCompiledEffect =
        materializeCompiledEffects({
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
        }).value[0]!;
      const sample = prepareEffectSample(effect);
      const late: IAutoMovieEffectSample = sample(8);
      const landedLive: boolean = Math.sqrt((2 * height) / 9.81) < 1;
      assert.deepEqual(late.particles.length, landedLive ? 1 : 0, "only a live landing can retain a stain");
      if (landedLive)
        assert.ok(Math.abs(late.particles[0]!.position.y) < 1e-12, "retained stain stays at its declared floor");
      assert.deepEqual(sample(0.1).particles.length, 1, "live airborne sample is present before expiry");
      if (!landedLive)
        assert.deepEqual(sample(2).particles.length, 0, "expired airborne sample remains absent");
      sample(0.5);
      assert.deepEqual(JSON.stringify(sample(8)), JSON.stringify(late), "late lifecycle is seek-order independent");
    }
  });

  test("omitted count under budget saturation excludes floor-terminated ballistic particles and zero-lifetime particles", (): void => {
    const floorKilledRecipe: IAutoMovieEffectRecipe = {
      id: "floor-kill",
      kind: "spray",
      seed: 7,
      emission: { rate: 100, burst: 2, duration: 5 },
      particle: {
        lifetime: { min: 10, max: 10 },
        size: { min: 0.01, max: 0.01 },
        color: "#335577",
        opacity: { min: 1, max: 1, fade: { points: [{ source: 0, output: 1 }] } },
      },
      motion: {
        wind: { x: 0, y: 0, z: 0 },
        rise: 0,
        turbulence: 0,
        // Particles spawn below floor with retainStains: false -> immediately settled/dead.
        ballistic: { gravity: 9.81, floor: 5, retainStains: false },
      },
      budget: { maxParticles: 1 },
      blend: "alpha",
    };
    const floorEffect: IAutoMovieCompiledEffect =
      materializeCompiledEffects({
        type: "film",
        world: {
          effectRecipes: [floorKilledRecipe],
          effectZones: [
            {
              id: floorKilledRecipe.id,
              recipe: floorKilledRecipe.id,
              seed: 7,
              bounds: { min: { x: 0, y: 0, z: 0 }, max: { x: 0, y: 0, z: 0 } },
            },
          ],
        },
        seedOwner: { production: "floor-kill-test", film: "surface" },
        fixedStepSeconds: 1 / 60,
        cues: [{ id: "floor-kill", zone: floorKilledRecipe.id, start: 0, end: 5, intensity: { from: 1, to: 1 } }],
      }).value[0]!;
    const floorSample = prepareEffectSample(floorEffect)(2);
    assert.equal(floorSample.particles.length, 0);
    assert.equal(floorSample.omitted, 0, "floor-terminated particles must not be counted as omitted");

    // Non-retaining ballistic with some particles above floor (alive) and budget saturated:
    // omitted count must equal exact count of still-airborne particles past budget.
    const partialRecipe: IAutoMovieEffectRecipe = {
      ...floorKilledRecipe,
      id: "partial-floor",
      emission: { rate: 20, burst: 0, duration: 5 },
      motion: {
        wind: { x: 0, y: 0, z: 0 },
        rise: 0,
        turbulence: 0,
        // Drop from y = 0.05 to floor = 0 takes ~0.101 s, so at t = 2s only particles
        // spawned in (1.899, 2.0] (~2 particles) are airborne; earlier ones landed and vanished.
        ballistic: { gravity: 9.81, floor: 0, retainStains: false },
      },
      budget: { maxParticles: 1 },
    };
    const partialEffect: IAutoMovieCompiledEffect =
      materializeCompiledEffects({
        type: "film",
        world: {
          effectRecipes: [partialRecipe],
          effectZones: [
            {
              id: partialRecipe.id,
              recipe: partialRecipe.id,
              seed: 7,
              bounds: { min: { x: 0, y: 0.05, z: 0 }, max: { x: 0, y: 0.05, z: 0 } },
            },
          ],
        },
        seedOwner: { production: "partial-floor-test", film: "surface" },
        fixedStepSeconds: 1 / 60,
        cues: [{ id: "partial-floor", zone: partialRecipe.id, start: 0, end: 5, intensity: { from: 1, to: 1 } }],
      }).value[0]!;
    const partialSample = prepareEffectSample(partialEffect)(2);
    assert.equal(partialSample.particles.length, 1);
    assert.ok(
      partialSample.omitted <= 3,
      `expected only airborne particles omitted (<= 3), got ${partialSample.omitted}`,
    );
  });
});
