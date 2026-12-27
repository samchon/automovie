import { nclose } from "@automovie/config";
import type { IAutoMovieDrivenCurve, IAutoMovieFluidDomain, IAutoMovieFluidFeature } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { sprayRecipe } from "../test/engine/sprayRecipe";
import { presentation } from "./presentation";

/** A walled dam of two cells with ten steps of a tenth of a second. */
const dam: IAutoMovieFluidDomain = {
  version: 1, id: "dam", units: "meter",
  grid: { columns: 2, rows: 1, cellX: 1, cellZ: 1, origin: { x: 0, y: 0, z: 0 } },
  solver: { fixedStepDuration: 0.1, gravity: 10, drag: 0, dryDepth: 0, referenceDepth: 1, maxSteps: 10 },
  boundaries: { xMin: "wall", xMax: "wall", zMin: "wall", zMax: "wall" },
  bed: [0, 0], depth: [1, 0], solid: [false, false], sources: [], drains: [], emitters: [],
};

function read(domain: IAutoMovieFluidDomain, mode: IAutoMovieFluidFeature["mode"], time: number) {
  const prepared = presentation.fluid({ feature: { id: "pool", environment: "house", space: "court", domain: "dam", mode, boundaries: [], material: null }, domain });
  assert.ok(prepared.success);
  const { success, value, warnings = [] } = prepared.value.read({ time });
  assert.ok(success && value);
  return { step: value.state.step, told: warnings.map(({ kind, severity }) => [kind, severity]) };
}

test("a fluid stands at its last step from there on, and that is told", (): void => {
  const told = [["uncalculated", "warning"]];
  assert.deepEqual(read(dam, "simulated", 1), { step: 10, told: [] });
  assert.deepEqual(read(dam, "simulated", 5), { step: 10, told });
  // Eleven of the greatest inflow outgrow every number in the first tenth of a second.
  const sources: IAutoMovieFluidDomain["sources"] = Array.from({ length: 11 }, (_, index) => ({ id: `surge-${index}`, column: 0, row: 0, flowRate: Number.MAX_VALUE, start: 0, end: null }));
  assert.deepEqual(read({ ...dam, sources }, "simulated", 0.5), { step: 0, told });
});

test("a fluid that never moves is known at every second", (): void => {
  assert.deepEqual(read(dam, "static", 5), { step: 0, told: [] });
});

test("presentation.effect returns a playable stream beside findings for invalid clock, budget or huge ordinal", () => {
  const base = sprayRecipe();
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
  assert.deepEqual(bound.errors.map(({ kind, segments }) => [kind, ...segments]), [
    ["parameter", "fixedStepDuration"],
    ["parameter", "recipe", "emission", "burst"],
    ["parameter", "recipe", "budget", "maxParticles"],
  ]);
  assert.ok(bound.value !== null);
  assert.equal(bound.value.maxParticles, 1);
  assert.equal(bound.value.capacity, 0);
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

test("a retained landing has its own rotation on every seek and keeps its landing age", (): void => {
  const recipe = sprayRecipe();
  recipe.motion.rise = -2;
  recipe.motion.ballistic = { gravity: 0, floor: 0, retainStains: true };
  recipe.particle.turn = { type: "tumble", min: 1, max: 2 };
  const point = { x: 0, y: 1, z: 0 };
  const compiled = presentation.effects({
    type: "film", seedOwner: { production: "test", film: "stain" },
    world: { effectRecipes: [recipe], effectZones: [
      { id: "jet", recipe: recipe.id, seed: 7, bounds: { min: point, max: point } },
    ] },
    fixedStepSeconds: 0.125,
    cues: [{ id: "start", zone: "jet", start: 0, end: 3, intensity: { from: 1, to: 1 } }],
  });
  assert(compiled.success);
  const reader = presentation.effect(compiled.value[0]!).value!;
  const later = reader.read({ time: 2 }).value!.particles[0]!;
  assert.ok(nclose(later.ageRatio, 0.5, 1e-12));
  later.rotation!.x = 9;
  const times = [2, 0.5, 0.25, 2].map((time) => ({ time }));
  const expected = presentation.effect(compiled.value[0]!).value!.batch(times);
  const answers = reader.batch(times);
  assert.deepEqual(answers, expected);
  answers[0]!.value!.particles[0]!.rotation!.w = -9;
  assert.deepEqual(answers[3], expected[3]);
  assert.deepEqual(reader.read({ time: 2 }), expected[0]);
});

test("a particle fades along the curve of its recipe, or as half a sine without one", () => {
  function opacity(fade: IAutoMovieDrivenCurve | undefined, time: number): number {
    const base = sprayRecipe();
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
  const spray = sprayRecipe();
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
