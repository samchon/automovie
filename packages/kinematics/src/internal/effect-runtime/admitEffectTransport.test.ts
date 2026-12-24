import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieEffectRecipe } from "@automovie/interface";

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
      opacity: { min: 0.8, max: 0.8, envelope: "constant" },
    },
    motion: { wind: { x: 0, y: 0, z: 0 }, rise: 0, turbulence: 0 },
    budget: { maxParticles: 128, lodDistance: 100 },
    blend: "alpha",
  };
}

const ballistic = (fields: Partial<IAutoMovieEffectRecipe.IMotionBallistic>): IAutoMovieEffectRecipe => {
  const base = recipe();
  return { ...base, motion: { ...base.motion, ballistic: { gravity: 9.8, floor: 0, retainStains: false, ...fields } } };
};

describe("admitEffectTransport", () => {
  test("admits any finite size, factor and speed, with or without ballistic transport", () => {
    admitEffectTransport(recipe());
    // The ash of a volcano rises at 300 m/s and its cloud is 2 km wide.
    admitEffectTransport(ballistic({ stainSizeMultiplier: 40, velocitySpread: { x: 0, y: 300, z: 1 } }));
    const base = recipe();
    for (const end of [0.03, 20, 2_000])
      admitEffectTransport({ ...base, particle: { ...base.particle, size: { min: 0.02, max: 0.03, end } } });
    for (const lodStride of [1, 9]) admitEffectTransport({ ...base, budget: { ...base.budget, lodStride } });
  });

  test("refuses a stride that is no count", () => {
    const base = recipe();
    for (const lodStride of [0, -1, 1.5, Infinity])
      assert.throws(() => admitEffectTransport({ ...base, budget: { ...base.budget, lodStride } }), /Invalid effect thinning stride/, `${lodStride}`);
  });

  test("refuses an unknown opacity envelope", () => {
    const base = recipe();
    assert.throws(
      () => admitEffectTransport({ ...base, particle: { ...base.particle, opacity: { min: 1, max: 1, envelope: "pulse" } } } as unknown as IAutoMovieEffectRecipe),
      /Invalid effect opacity envelope/,
    );
  });

  test("refuses a final extent below the largest size or without an end", () => {
    const base = recipe();
    for (const end of [0.025, Infinity])
      assert.throws(
        () => admitEffectTransport({ ...base, particle: { ...base.particle, size: { min: 0.02, max: 0.03, end } } }),
        /Invalid effect final particle extent/,
        `${end}`,
      );
  });

  test("refuses ballistic transport outside its ranges", () => {
    for (const fields of [
      { gravity: -1 },
      { stainSizeMultiplier: 0 },
      { stainSizeMultiplier: Infinity },
      { velocitySpread: { x: -0.1, y: 0, z: 0 } },
      { velocitySpread: { x: 0, y: 0, z: Infinity } },
    ])
      assert.throws(() => admitEffectTransport(ballistic(fields)), /Invalid effect ballistic transport/, JSON.stringify(fields));
  });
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
  const samples = bound.value.batch([{ time: 0 }, { time: 0, cameraDistance: -1 }, { time: 1 }, { time: 0 }]);
  assert.equal(samples[0]?.value?.particles.length, 1);
  assert.equal(samples[1]?.success, false);
  assert.equal(samples[2]?.value?.active, false);
  assert.deepEqual(samples[0], samples[3]);
  input.world.effectZones.push(zone);
  assert.equal(presentation.effects(input).success, false);
  input.world.effectZones.length = 0;
  assert.equal(presentation.effects(input).success, false);
  assert.deepEqual(bound.value.read({ time: 0 }), samples[0]);
});
