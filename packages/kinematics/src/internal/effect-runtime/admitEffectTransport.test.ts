import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";
import type { IAutoMovieDrivenCurve, IAutoMovieEffectRecipe } from "@automovie/interface";

import { presentation } from "./presentation";
import { admitEffectTransport } from "./admitEffectTransport";

function recipe(): IAutoMovieEffectRecipe {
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

const ballistic = (fields: Partial<IAutoMovieEffectRecipe.IMotionBallistic>): IAutoMovieEffectRecipe => {
  const base = recipe();
  return { ...base, motion: { ...base.motion, ballistic: { gravity: 9.8, floor: 0, retainStains: false, ...fields } } };
};

describe("admitEffectTransport", () => {
  test("admits any finite size, factor and speed, with or without ballistic transport", () => {
    assert.deepEqual(admitEffectTransport(recipe()).findings, []);
    // The ash of a volcano rises at 300 m/s and its cloud is 2 km wide.
    assert.deepEqual(
      admitEffectTransport(ballistic({ stainSizeMultiplier: 40, velocitySpread: { x: 0, y: 300, z: 1 } })).findings,
      [],
    );
    const base = recipe();
    for (const end of [0.03, 20, 2_000])
      assert.deepEqual(
        admitEffectTransport({ ...base, particle: { ...base.particle, size: { min: 0.02, max: 0.03, end } } }).findings,
        [],
      );
  });

  test("mends a fade without points, out of order or outside zero and one beside findings", () => {
    const base = recipe();
    for (const points of [
      [],
      [{ source: 0.5, output: 1 }, { source: 0.5, output: 0 }],
    ]) {
      const admitted = admitEffectTransport({ ...base, particle: { ...base.particle, opacity: { min: 1, max: 1, fade: { points } } } });
      assert.equal(admitted.findings.length, 1, JSON.stringify(points));
      assert.equal(admitted.recipe.particle.opacity.fade, undefined);
    }
    for (const [output, clamped] of [[-0.1, 0], [1.5, 1]] as const) {
      const admitted = admitEffectTransport({
        ...base,
        particle: { ...base.particle, opacity: { min: 1, max: 1, fade: { points: [{ source: 0, output }] } } },
      });
      assert.equal(admitted.findings.length, 1);
      assert.equal(admitted.recipe.particle.opacity.fade?.points[0]?.output, clamped);
    }
  });

  test("mends a final extent below the largest size or without an end beside findings", () => {
    const base = recipe();
    for (const end of [0.025, Infinity]) {
      const admitted = admitEffectTransport({ ...base, particle: { ...base.particle, size: { min: 0.02, max: 0.03, end } } });
      assert.equal(admitted.findings.length, 1, `${end}`);
      assert.equal(admitted.recipe.particle.size.end, 0.03);
    }
  });

  test("mends ballistic transport and budget fields outside their ranges beside findings", () => {
    for (const fields of [
      { gravity: -1 },
      { stainSizeMultiplier: 0 },
      { stainSizeMultiplier: Infinity },
      { velocitySpread: { x: -0.1, y: 0, z: 0 } },
      { velocitySpread: { x: 0, y: 0, z: Infinity } },
    ]) {
      const admitted = admitEffectTransport(ballistic(fields));
      assert.ok(admitted.findings.length > 0, JSON.stringify(fields));
      const mended = admitted.recipe.motion.ballistic!;
      assert.ok(mended.gravity >= 0 && mended.gravity < Infinity);
      if (mended.stainSizeMultiplier !== undefined)
        assert.ok(mended.stainSizeMultiplier > 0 && mended.stainSizeMultiplier < Infinity);
      if (mended.velocitySpread !== undefined)
        assert.ok([mended.velocitySpread.x, mended.velocitySpread.y, mended.velocitySpread.z].every((v) => v >= 0 && v < Infinity));
    }
    const bad = recipe();
    const mendedBudget = admitEffectTransport({
      ...bad,
      emission: { ...bad.emission, burst: -3 },
      budget: { maxParticles: 0 },
    });
    assert.equal(mendedBudget.findings.length, 2);
    assert.equal(mendedBudget.recipe.emission.burst, 0);
    assert.equal(mendedBudget.recipe.budget.maxParticles, 1);
  });

  test("presentation.effect returns a playable stream beside findings for invalid clock, budget or huge ordinal", () => {
    const base = recipe();
    const compiled = presentation.effects({
      type: "film",
      seedOwner: { production: "test", film: "mended" },
      world: {
        effectRecipes: [base],
        effectZones: [{ id: "jet", recipe: base.id, seed: 7, bounds: { min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 1, z: 1 } } }],
      },
      fixedStepSeconds: 1 / 60,
      cues: [{ id: "start", zone: "jet", start: 0, end: 2, intensity: { from: 1, to: 1 } }],
    });
    assert.ok(compiled.success);
    const broken = structuredClone(compiled.value[0]!);
    broken.fixedStepDuration = 0;
    broken.recipe.budget.maxParticles = 0;
    broken.recipe.emission.burst = -2;
    const bound = presentation.effect(broken);
    assert.equal(bound.success, false);
    assert.ok(bound.errors.length >= 3);
    assert.ok(bound.value !== null);
    const sampled = bound.value.read({ time: 0.5 });
    assert.equal(sampled.success, true);
    assert.equal(sampled.value.active, true);

    const overflowed = structuredClone(compiled.value[0]!);
    overflowed.recipe.emission = { rate: 1e18, burst: 0, duration: 10 };
    const boundHuge = presentation.effect(overflowed);
    assert.equal(boundHuge.success, true);
    const hugeSample = boundHuge.value.read({ time: 1 });
    assert.equal(hugeSample.success, false);
    assert.ok(hugeSample.value !== null);
    assert.equal(hugeSample.errors[0]?.kind, "range");
  });
});

test("a particle fades along the curve of its recipe, or as half a sine without one", () => {
  function opacity(fade: IAutoMovieDrivenCurve | undefined, time: number): number {
    const base = recipe();
    const spray = { ...base, particle: { ...base.particle, opacity: { min: 0.8, max: 0.8, fade } } };
    const effects = presentation.effects({
      type: "film", seedOwner: { production: "test", film: "smoke" },
      world: { effectRecipes: [spray], effectZones: [{ id: "jet", recipe: spray.id, seed: 7,
        bounds: { min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 1, z: 1 } } }] },
      fixedStepSeconds: 1 / 120,
      cues: [{ id: "start", zone: "jet", start: 0, end: 2, intensity: { from: 1, to: 1 } }],
    });
    assert.ok(effects.success);
    const bound = presentation.effect(effects.value[0]!);
    assert.ok(bound.success);
    return bound.value.read({ time }).value!.particles[0]!.opacity;
  }
  // The one particle lives from 0 to 1 second.
  const smoke: IAutoMovieDrivenCurve = {
    points: [{ source: 0, output: 0 }, { source: 0.5, output: 1 }, { source: 1, output: 0.5 }],
  };
  assert.ok(nclose(opacity(smoke, 0.25), 0.8 * 0.5, 1e-9));
  assert.ok(nclose(opacity(smoke, 0.75), 0.8 * 0.75, 1e-9));
  assert.ok(nclose(opacity(undefined, 0.25), 0.8 * Math.SQRT1_2, 1e-9));
});

test("compiled cue reads retain their stream and reject ambiguous dependencies", () => {
  const spray = recipe();
  const zone = { id: "jet", recipe: spray.id, seed: 7,
    bounds: { min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 1, z: 1 } } };
  const input = {
    type: "film" as const, seedOwner: { production: "test", film: "pond" },
    world: { effectRecipes: [spray], effectZones: [zone] }, fixedStepSeconds: 1 / 120,
    cues: [{ id: "start", zone: "jet", start: 0, end: 1, intensity: { from: 1, to: 1 } }],
  };
  const result = presentation.effects(input);
  assert.ok(result.success);
  const bound = presentation.effect(result.value[0]!);
  assert.ok(bound.success);
  const samples = bound.value.batch([{ time: 0 }, { time: 1 }, { time: 0 }]);
  assert.equal(samples[0]?.value?.particles.length, 1);
  assert.equal(samples[1]?.value?.active, false);
  assert.deepEqual(samples[0], samples[2]);
  input.world.effectZones.push(zone);
  assert.equal(presentation.effects(input).success, false);
  input.world.effectZones.length = 0;
  assert.equal(presentation.effects(input).success, false);
  assert.deepEqual(bound.value.read({ time: 0 }), samples[0]);
});
