import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import { type IAutoMovieCompiledEffect, type IAutoMovieContactReceipt, type IAutoMovieEffectRecipe, type IAutoMovieEffectSample, type IAutoMovieVector3 } from "@automovie/interface";
import { AutoMoviePhysicsEffect } from "@automovie/physics";
import { describe, test, vi } from "vitest";
import { filmEffectRecipe } from "../test/engine/filmEffectRecipe";
import { filmEffectWorld } from "../test/engine/filmEffectWorld";
import { filmEffectZone } from "../test/engine/filmEffectZone";
import { materializeCompiledEffects } from "./materializeCompiledEffects";

function readWords<T>(read: () => T) {
  const spy = vi.spyOn(DataView.prototype, "setFloat64");
  try {
    const value = read();
    return { value, words: spy.mock.calls.map(([, word]) => word) };
  } finally {
    spy.mockRestore();
  }
}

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
        recipes: [recipe],
        zones: [
          {
            id: "outlet",
            recipe: recipe.id,
            seed: 11,
            bounds: { min: origin, max: origin },
          },
        ],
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
    const older: IAutoMovieEffectSample = AutoMoviePhysicsEffect.prepare(expanding)(1.75);
    const halfway: IAutoMovieEffectSample = AutoMoviePhysicsEffect.prepare(expanding)(1.5);
    assert.ok(older.particles.length === 2 &&
        halfway.particles.length === 2 &&
        nclose(older.particles[0].size, 0.25, 1e-6) &&
        nclose(older.particles[1].size, 0.15, 1e-6) &&
        nclose(halfway.particles[0].size, 0.2, 1e-6) &&
        nclose(halfway.particles[1].size, 0.1, 1e-6), "different birth times produce different extents at one seek");

    const fixed: IAutoMovieCompiledEffect = compile();
    const stain: IAutoMovieCompiledEffect = compile(0.3, true);
    assert.ok(nclose(AutoMoviePhysicsEffect.prepare(fixed)(1.75).particles[0].size, 0.1, 1e-6) &&
        nclose(AutoMoviePhysicsEffect.prepare(stain)(1.5).particles[0].size, 0.4, 1e-6) &&
        nclose(AutoMoviePhysicsEffect.prepare(stain)(2.25).particles[0].size, 0.4, 1e-6), "legacy extent stays fixed and the retained stain keeps its landing extent");

    const endpoints: readonly [number, number][] = [
      [0.1, 0.1],
      [20, 10.05],
      [2_000, 1_000.05],
    ];
    for (const [end, halfwaySize] of endpoints)
      assert.ok(nclose(
          AutoMoviePhysicsEffect.prepare(compile(end))(1.5).particles[0].size,
          halfwaySize,
          1e-6,
        ), `endpoint ${end} m is accepted and used at half life`);
    for (const invalid of [0.09, -1]) {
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
        nclose(AutoMoviePhysicsEffect.prepare(result.value[0]!)(1.5).particles[0]!.size, 0.1, 1e-6),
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
      recipes: [recipe],
      zones: [filmEffectZone("yard", recipe.id, seed)],
      seedOwner: { production: "production", film: "film" },
      fixedStepSeconds: 0.05,
      cues: [{ id: "smoke", zone: "yard", start: 0, end: 10, intensity: { from: 1, to: 1 } }],
    }).value[0]!;
  }

  test("each live particle is drawn or counted", (): void => {
    // At 5.05 s those born from 3.1 to 5.0 s live, which have the numbers 30 to 49.
    for (const [maxParticles, drawn] of [[64, 20], [20, 20], [8, 8]] as const) {
      const sample: IAutoMovieEffectSample = AutoMoviePhysicsEffect.prepare(stream({ maxParticles }))(5.05);
      assert.deepEqual(sample.particles.map((one) => one.index), Array.from({ length: drawn }, (_, i) => 30 + i));
      assert.equal(sample.omitted, 20 - drawn);
    }
    assert.equal(AutoMoviePhysicsEffect.prepare(stream({ maxParticles: 1 }))(10).omitted, 0);
  });

  test("the birth tick belongs to the stream, including a shifted cue", (): void => {
    for (const start of [0, 10]) {
      const streamAt = stream({ maxParticles: 3 });
      const sample = AutoMoviePhysicsEffect.prepare({ ...streamAt, start, end: start + 1, fixedStepDuration: 0.01 });
      for (const [time, count] of [[0.3, 3], [0.29, 2], [0.31, 3], [0.3, 3]] as const) {
        const frame = sample(start + time);
        assert.deepEqual(frame.particles.map(({ index }) => index), Array.from({ length: count }, (_, i) => i));
        if (time === 0.3) assert.ok(nclose(frame.particles[2]!.ageRatio, 0, 1e-12));
      }
    }
  });

  test("a same-age burst needs only the drawn prefix while every particle lives", (): void => {
    for (const burst of [32, 64]) {
      const effect = stream({ maxParticles: 1 }, (recipe) => {
        recipe.emission = { burst, rate: 0, duration: 1 };
      });
      let reads: number = 0;
      effect.recipe.budget = { get maxParticles(): number { ++reads; return 1; } };
      const sample = AutoMoviePhysicsEffect.prepare(effect);
      for (const second of [2, 0, 1, 3, 0]) {
        reads = 0;
        const frame = sample(second);
        assert.deepEqual(frame.particles.map(({ index }) => index), second < 2 ? [0] : []);
        assert.equal(frame.omitted, second < 2 ? burst - 1 : 0);
        // The single drawn particle and the first omitted one bound the budget reads.
        assert.ok(reads <= (second < 2 ? 3 : 0));
      }
      effect.recipe.particle.lifetime = { min: 0.5, max: 2 };
      const mixed = AutoMoviePhysicsEffect.prepare(effect)(1);
      const all = AutoMoviePhysicsEffect.prepare({
        ...effect, recipe: { ...effect.recipe, budget: { maxParticles: burst } },
      })(1);
      assert.ok(all.particles.length > 1 && all.particles.length < burst);
      assert.deepEqual(mixed.particles, all.particles.slice(0, 1));
      assert.equal(mixed.omitted, all.particles.length - 1);
    }
  });

  test("a sparse late read keeps the last cached particle distinct from the next one", (): void => {
    const effect = stream({ maxParticles: 1 }, (recipe) => {
      recipe.emission = { rate: 1, burst: 0, duration: 70_000 };
      recipe.particle.lifetime = { min: 1, max: 1 };
    });
    effect.end = 70_001;
    const read = AutoMoviePhysicsEffect.prepare(effect);
    for (const time of [65_536, 1, 65_537, 65_536]) {
      const sample = read(time);
      assert.deepEqual(sample.particles.map(({ index }) => index), [time - 1]);
      assert.deepEqual(sample, AutoMoviePhysicsEffect.prepare(effect)(time));
    }
  });

  test.each([
    { count: 128, floor: false }, { count: 256, floor: false },
    { count: 128, floor: true }, { count: 256, floor: true },
  ])("counts the tail of $count births without drawing it (floor=$floor)", ({ count, floor }): void => {
    const effect = stream({ maxParticles: 1 }, (recipe) => {
      recipe.emission = { burst: count / 2, rate: count / 2, duration: 1 };
      recipe.particle.lifetime = floor ? { min: 4, max: 4 } : { min: 0.25, max: 3 };
      recipe.particle.opacity.fade = { points: [{ source: 0, output: 1 }] };
      recipe.motion.turbulence = 0.4;
      if (floor)
        recipe.motion.ballistic = { gravity: 0.5, floor: 0, retainStains: false };
    });
    const whole = AutoMoviePhysicsEffect.prepare({
      ...effect, recipe: { ...effect.recipe, budget: { maxParticles: count } },
    });
    let checks: number = 0;
    effect.recipe.budget = { get maxParticles(): number { ++checks; return 1; } };
    const sample = AutoMoviePhysicsEffect.prepare(effect);
    const seeks = [1.25, 0.5, 1, 0.75, 1.1, 1.05, 1.15, 1.2, 1.25, 1, 0.75, 1.1];
    const expected = seeks.map((time) => whole(time));
    const measured = readWords(() => seeks.map((time) => sample(time)));
    for (const [i, frame] of measured.value.entries()) {
      const live = expected[i]!.particles;
      assert.ok(live.length > 1 && live.length < count);
      assert.deepEqual(frame.particles, live.slice(0, 1));
      assert.equal(frame.omitted, live.length - 1);
    }
    // Only a drawn particle needs horizontal turbulence. A budget check
    // inside the omitted tail also costs one read per particle per frame.
    assert.ok(measured.words.length <= 12 * seeks.length && checks <= count + 3 * seeks.length,
      `floor=${floor}, ${measured.words.length} turbulence words, ${checks} budget reads`);
  });

  test("the budget preserves the first live particles and counts the rest", (): void => {
    for (const seed of [0, 11, 46]) {
      const effect: IAutoMovieCompiledEffect = stream({ maxParticles: 1 + (seed % 9) }, (recipe) => {
        recipe.emission = { rate: 5 + seed, burst: seed % 4, duration: 1 + (seed % 7) };
        recipe.particle.lifetime = { min: 0.5, max: 1 + (seed % 3) };
        recipe.motion.ballistic = { gravity: 1, floor: 0, retainStains: seed % 2 === 0, velocitySpread: { x: 1, y: 2, z: 1 } };
      }, seed);
      const sample = AutoMoviePhysicsEffect.prepare(effect);
      // The compiled stream keeps its seed, so that only the budgets differ.
      const whole = AutoMoviePhysicsEffect.prepare({
        ...effect, recipe: { ...effect.recipe, budget: { maxParticles: 100_000 } },
      });
      for (const second of [0, 0.7, 3.3, 9.9]) {
        const { particles, omitted } = sample(second);
        const all = whole(second);
        assert.equal(all.omitted, 0);
        assert.deepEqual(particles, all.particles.slice(0, effect.recipe.budget.maxParticles));
        assert.equal(omitted, all.particles.length - particles.length);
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
      recipes: [recipe],
      zones: [{ id: "yard", recipe: recipe.id, seed: 3, bounds: { min: { x: 0, y: 2, z: 0 }, max: { x: 0, y: 2, z: 0 } } }],
      seedOwner: { production: "production", film: "film" },
      fixedStepSeconds: 0.125,
      cues: [{ id: "paper", zone: "yard", start: 0, end: 4, intensity: { from: 1, to: 1 } }],
    }).value[0]!;
  }

  test("a particle states the velocity of its fall, and none once it lies", (): void => {
    const sample = AutoMoviePhysicsEffect.prepare(thrown());
    for (const { velocity, rotation } of sample(0.5).particles) {
      assert.deepEqual([velocity.x, velocity.z, rotation], [1, 0, undefined]);
      assert.ok(nclose(velocity.y, 3 - 9.80665 / 2, 1e-12));
    }
    for (const { velocity } of sample(2).particles)
      assert.deepEqual(velocity, { x: 0, y: 0, z: 0 });
  });

  test.each([8, 16])("a burst of %i without stains needs no landing range and lands once per particle", (burst) => {
    const effect = thrown();
    effect.recipe.emission.burst = burst;
    let floors = 0;
    effect.recipe.motion.ballistic = {
      gravity: 9.80665,
      get floor() { ++floors; return 0; },
      retainStains: false,
    };
    const read = AutoMoviePhysicsEffect.prepare(effect);
    assert.equal(floors, 0);
    for (const second of [0.5, 2, 0.25, 0.5]) {
      const { particles } = read(second);
      assert.equal(particles.length, second === 2 ? 0 : burst);
      assert.equal(floors, burst);
    }
  });

  test("a fast downward particle still starts above the floor", (): void => {
    for (const speed of [-1e9, -1e200]) {
      const effect = thrown();
      effect.recipe.motion.rise = speed;
      effect.recipe.motion.ballistic = { gravity: 1, floor: 0, retainStains: false };
      const read = AutoMoviePhysicsEffect.prepare(effect);
      assert.equal(read(0).particles[0]?.position.y, 2);
      assert.equal(read(0.125).particles.length, 0);
    }
  });

  test("a tumbling particle turns by its rate and comes to lie on its face", (): void => {
    const sample = AutoMoviePhysicsEffect.prepare(thrown({ type: "tumble", min: 2, max: 2 }));
    const [before, after, lying] = [0.25, 0.5, 2].map((second) => sample(second).particles);
    const headings: Set<string> = new Set();
    for (const [index, { rotation }] of before!.entries()) {
      const next = after![index]!.rotation!;
      const same: number = Math.abs(rotation!.x * next.x + rotation!.y * next.y + rotation!.z * next.z + rotation!.w * next.w);
      // Half of the 0.5 rad between the two seconds.
      assert.ok(nclose(AutoMovieGeometryMath.acos(same), 0.25, 1e-9));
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
        ...filmEffectWorld(),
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
        AutoMoviePhysicsEffect.prepare(flash)(source / 24),
    );
    assert.deepEqual(samples.map((sample: IAutoMovieEffectSample): boolean => sample.active), [false, true, true, false], "simulation rounding neither drops the first owned frame nor extends the cue");
    assert.ok(nclose(samples[1]!.time, 0.04, 1e-6) && samples[1]!.particles.length === 2, "the first owned frame samples the opening burst at the authored start");
    const ramp = AutoMoviePhysicsEffect.prepare({ ...flash, intensity: { from: 0, to: 1 } });
    assert.ok(nclose(ramp(0.1).intensity, 0.75, 1e-12));
    assert.deepEqual([ramp(0.04).intensity, ramp(0.12).active], [0, false]);
  });
});

describe("Effect compiled impact sprays", (): void => {
  /**
   * A three-dimensional spray keeps its declared visible opacity, lands as
   * enlarged persistent stains on contact.
   */
  test("A three-dimensional spray keeps its declared visible opacity, lands as enlarged persistent stains on contact", (): void => {
    const receipt: IAutoMovieContactReceipt = {
      id: "controlled-surface",
      source: "solver",
      start: 1,
      end: 1,
      a: { body: "tool", link: "root", shape: "surface", material: "solid" },
      b: { body: "panel", link: "root", shape: "surface", material: "coating" },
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
          recipes: [recipe],
          zones: [{
            id: receipt.id,
            recipe: recipe.id,
            seed: 1,
            bounds: { min: receipt.point, max: receipt.point },
          }],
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
      const early: IAutoMovieEffectSample = AutoMoviePhysicsEffect.prepare(stream)(1.2);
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
      const late: IAutoMovieEffectSample = AutoMoviePhysicsEffect.prepare(stream)(20);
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
    assert.deepEqual(findings, [], "all measured spray and stain outcomes");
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
          recipes: [recipe],
          zones: [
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
      const sample = AutoMoviePhysicsEffect.prepare(effect);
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
        recipes: [floorKilledRecipe],
        zones: [
          {
            id: floorKilledRecipe.id,
            recipe: floorKilledRecipe.id,
            seed: 7,
            bounds: { min: { x: 0, y: 0, z: 0 }, max: { x: 0, y: 0, z: 0 } },
          },
        ],
        seedOwner: { production: "floor-kill-test", film: "surface" },
        fixedStepSeconds: 1 / 60,
        cues: [{ id: "floor-kill", zone: floorKilledRecipe.id, start: 0, end: 5, intensity: { from: 1, to: 1 } }],
      }).value[0]!;
    const floorSample = AutoMoviePhysicsEffect.prepare(floorEffect)(2);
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
        // spawned in (1.899, 2.0] (3 particles) are airborne; earlier ones landed and vanished.
        ballistic: { gravity: 9.81, floor: 0, retainStains: false },
      },
      budget: { maxParticles: 1 },
    };
    const partialEffect: IAutoMovieCompiledEffect =
      materializeCompiledEffects({
        type: "film",
        recipes: [partialRecipe],
        zones: [
          {
            id: partialRecipe.id,
            recipe: partialRecipe.id,
            seed: 7,
            bounds: { min: { x: 0, y: 0.05, z: 0 }, max: { x: 0, y: 0.05, z: 0 } },
          },
        ],
        seedOwner: { production: "partial-floor-test", film: "surface" },
        fixedStepSeconds: 1 / 60,
        cues: [{ id: "partial-floor", zone: partialRecipe.id, start: 0, end: 5, intensity: { from: 1, to: 1 } }],
      }).value[0]!;
    const partialSample = AutoMoviePhysicsEffect.prepare(partialEffect)(2);
    assert.equal(partialSample.particles.length, 1);
    // Born at 1.90, 1.95 and 2.00. The first is drawn and the next two omitted.
    assert.equal(partialSample.particles[0]!.index, 37);
    assert.equal(partialSample.omitted, 2);
  });

  test("same-age burst shares default sine fade evaluation while distinct ages evaluate each", (): void => {
    const makeBurst = (
      burst: number,
      variedLifetime: boolean,
      turbulence: number = 0,
    ): IAutoMovieCompiledEffect => {
      const recipe: IAutoMovieEffectRecipe = filmEffectRecipe();
      recipe.emission = { rate: 0, burst, duration: 1 };
      recipe.particle.lifetime = variedLifetime ? { min: 1, max: 2 } : { min: 2, max: 2 };
      recipe.particle.opacity = { min: 0.5, max: 0.9 };
      recipe.motion = { wind: { x: 0, y: 0, z: 0 }, rise: 0, turbulence };
      recipe.budget = { maxParticles: burst };
      return materializeCompiledEffects({
        type: "film",
        recipes: [recipe],
        zones: [filmEffectZone("yard", recipe.id, 13)],
        seedOwner: { production: "production", film: "film" },
        fixedStepSeconds: 0.05,
        cues: [{ id: "burst", zone: "yard", start: 0, end: 2, intensity: { from: 1, to: 1 } }],
      }).value[0]!;
    };
    // A sine reads the words of its angle, so a frame reads those of its fades and no others.
    const checkFades = (
      sample: ReturnType<typeof AutoMoviePhysicsEffect.prepare>,
      particles: number,
      fades: number,
    ): void => {
      const { value: frame, words } = readWords(() => sample(0.5));
      assert.equal(frame.particles.length, particles);
      const ratios: readonly number[] = [...new Set(frame.particles.map(({ ageRatio }) => ageRatio))];
      assert.equal(ratios.length, fades);
      const alone = readWords(() => ratios.map((ratio) => AutoMovieGeometryMath.sin(Math.PI * ratio)));
      assert.ok(alone.words.length >= 2 * fades);
      assert.deepEqual(words, alone.words);
    };
    // Zero turbulence skips per-particle trig and all burst particles share 1 sine fade call.
    for (const burst of [32, 64])
      checkFades(AutoMoviePhysicsEffect.prepare(makeBurst(burst, false, 0)), burst, 1);
    // With nonzero turbulence, subsequent frames still share 1 sine fade call across all 32 particles.
    const turbulent = AutoMoviePhysicsEffect.prepare(makeBurst(32, false, 0.5));
    turbulent(0.25);
    checkFades(turbulent, 32, 1);
    // Positive control: varied lifetimes produce distinct ageRatio values and evaluate each.
    checkFades(AutoMoviePhysicsEffect.prepare(makeBurst(16, true, 0)), 16, 16);
  });

  test("retainsStains bounds guaranteed persistence to <= B state reads on N and 2N shuffled seeks, skips expired prefix on guaranteed no-stain, and respects equality and mixed expiry", (): void => {
    const build = (props: {
      readonly rate: number;
      readonly maxParticles: number;
      readonly yMin: number;
      readonly yMax: number;
      readonly lifetime: { readonly min: number; readonly max: number };
      readonly rise: number;
      readonly gravity: number;
      readonly turbulence: number;
      readonly retainStains: boolean;
    }): IAutoMovieCompiledEffect => {
      const recipe: IAutoMovieEffectRecipe = filmEffectRecipe();
      recipe.emission = { rate: props.rate, burst: 0, duration: 5 };
      recipe.particle.lifetime = props.lifetime;
      recipe.particle.size = { min: 0.05, max: 0.05 };
      recipe.particle.opacity = { min: 1, max: 1, fade: { points: [{ source: 0, output: 1 }] } };
      recipe.motion = {
        wind: { x: 0, y: 0, z: 0 },
        rise: props.rise,
        turbulence: props.turbulence,
        ballistic: { gravity: props.gravity, floor: 0, retainStains: props.retainStains },
      };
      recipe.budget = { maxParticles: props.maxParticles };
      return materializeCompiledEffects({
        type: "film",
        recipes: [recipe],
        zones: [{
          id: "zone",
          recipe: recipe.id,
          seed: 29,
          bounds: { min: { x: 0, y: props.yMin, z: 0 }, max: { x: 0, y: props.yMax, z: 0 } },
        }],
        seedOwner: { production: "stains", film: "fast" },
        fixedStepSeconds: 0.05,
        cues: [{ id: "cue", zone: "zone", start: 0, end: 6, intensity: { from: 1, to: 1 } }],
      }).value[0]!;
    };

    // 1. Uniform guaranteed persistence (landing = 0.2 s < minLifetime = 0.5 s), B = 2, N vs 2N late-first shuffled seeks.
    const countWords = (rate: number): { readonly words: number; readonly omitted: number; readonly indices: readonly number[] } => {
      const sample = AutoMoviePhysicsEffect.prepare(build({
        rate, maxParticles: 2, yMin: 0.2, yMax: 0.2,
        lifetime: { min: 0.5, max: 0.5 }, rise: -1, gravity: 0, turbulence: 0.4, retainStains: true,
      }));
      const seeks: readonly number[] = [4.5, 2.0, 4.9, 3.0];
      const measured = readWords(() => seeks.map((t) => sample(t)));
      const late = measured.value[0]!;
      return {
        words: measured.words.length,
        omitted: late.omitted,
        indices: late.particles.map((p) => p.index),
      };
    };
    const small = countWords(20);
    const large = countWords(40);
    // Each particle with turbulence > 0 reads trig words once; O(B) keeps word count identical for N and 2N!
    assert.equal(small.words, large.words, `expected identical O(B) work across N and 2N: ${small.words} vs ${large.words}`);
    assert.ok(small.words > 0 && small.words <= 24, `expected bounded O(B) trig word reads for B=2, got ${small.words}`);
    assert.deepEqual(small.indices, [0, 1]);
    assert.deepEqual(large.indices, [0, 1]);
    assert.equal(small.omitted, 20 * 4.5 - 2);
    assert.equal(large.omitted, 40 * 4.5 - 2);

    // 2. Dual branch: guaranteed no-stain (landing = 5 s >= maxLifetime = 0.5 s) skips expired prefix cleanly.
    const noStain = AutoMoviePhysicsEffect.prepare(build({
      rate: 20, maxParticles: 2, yMin: 5, yMax: 5,
      lifetime: { min: 0.5, max: 0.5 }, rise: -1, gravity: 0, turbulence: 0.4, retainStains: true,
    }));
    const noStainLate = readWords(() => noStain(4.5));
    assert.equal(noStainLate.value.particles.length, 2);
    assert.equal(noStainLate.value.particles[0]!.index, 80);
    assert.equal(noStainLate.value.omitted, 8);
    // Only the 2 retained tail particles call cos/sin (expired prefix 0..79 skipped completely).
    assert.ok(noStainLate.words.length > 0 && noStainLate.words.length <= 24, `expected bounded O(B) trig word reads after skipping expired prefix, got ${noStainLate.words.length}`);

    // 3. Exact equality landing === lifetime (0.5 === 0.5): expires without forming a retained stain.
    const equalSample = AutoMoviePhysicsEffect.prepare(build({
      rate: 10, maxParticles: 4, yMin: 0.5, yMax: 0.5,
      lifetime: { min: 0.5, max: 0.5 }, rise: -1, gravity: 0, turbulence: 0, retainStains: true,
    }));
    const atBoundary = equalSample(2.0);
    // Only particles born in (1.5, 2.0] (ages < 0.5) survive; older ones expired at landing === lifetime.
    assert.deepEqual(atBoundary.particles.map((p) => p.index), [15, 16, 17, 18]);
    assert.equal(atBoundary.omitted, 1);

    // 4. Mixed heights (some land before lifetime and persist as stains, others expire airborne):
    // preserves exact index order and omitted count vs high-budget reference on the same compiled seed.
    const mixedBase = build({
      rate: 10, maxParticles: 100, yMin: 0.1, yMax: 0.9,
      lifetime: { min: 0.5, max: 0.5 }, rise: -1, gravity: 0, turbulence: 0, retainStains: true,
    });
    const mixedLimited = AutoMoviePhysicsEffect.prepare({
      ...mixedBase,
      recipe: { ...mixedBase.recipe, budget: { ...mixedBase.recipe.budget, maxParticles: 2 } },
    })(2.0);
    const mixedFull = AutoMoviePhysicsEffect.prepare(mixedBase)(2.0);
    assert.deepEqual(
      mixedLimited.particles.map((p) => p.index),
      mixedFull.particles.slice(0, 2).map((p) => p.index),
    );
    assert.equal(mixedLimited.omitted, mixedFull.particles.length - 2);
  });
});
