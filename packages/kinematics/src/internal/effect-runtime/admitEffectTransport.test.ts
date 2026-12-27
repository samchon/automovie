import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieEffectRecipe } from "@automovie/interface";

import { sprayRecipe } from "../test/engine/sprayRecipe";
import { admitEffectTransport } from "./admitEffectTransport";

const ballistic = (fields: Partial<IAutoMovieEffectRecipe.IMotionBallistic>): IAutoMovieEffectRecipe => {
  const base = sprayRecipe();
  return { ...base, motion: { ...base.motion, ballistic: { gravity: 9.8, floor: 0, retainStains: false, ...fields } } };
};

describe("admitEffectTransport", () => {
  test("wind combination overflow is reported before any optional velocity spread", () => {
    for (const sign of [-1, 1]) {
      const recipe = sprayRecipe();
      const speed = sign * Number.MAX_VALUE;
      recipe.motion = { wind: { x: speed, y: speed, z: 0 }, rise: speed, turbulence: Number.MAX_VALUE };
      const result = admitEffectTransport(recipe);
      assert.deepEqual(result.findings.map(({ segments }) => segments), [
        ["motion", "rise"], ["motion", "turbulence"],
      ]);
      assert.equal(Math.abs(result.recipe.motion.rise), 0);
      assert.equal(result.recipe.motion.turbulence, 0);
      assert.equal(recipe.motion.rise, speed);
    }
  });

  test("admits a declared size, factor and speed, with or without ballistic transport", () => {
    assert.deepEqual(admitEffectTransport(sprayRecipe()).findings, []);
    // The ash of a volcano rises at 300 m/s and its cloud is 2 km wide.
    assert.deepEqual(
      admitEffectTransport(ballistic({ stainSizeMultiplier: 40, velocitySpread: { x: 0, y: 300, z: 1 } })).findings,
      [],
    );
    const base = sprayRecipe();
    for (const end of [0.03, 20, 2_000])
      assert.deepEqual(
        admitEffectTransport({ ...base, particle: { ...base.particle, size: { min: 0.02, max: 0.03, end } } }).findings,
        [],
      );
  });

  test("mends a fade without points, out of order or outside zero and one beside findings", () => {
    const base = sprayRecipe();
    for (const points of [
      [],
      [{ source: 0.5, output: 1 }, { source: 0.5, output: 0 }],
    ]) {
      const admitted = admitEffectTransport({ ...base, particle: { ...base.particle, opacity: { min: 1, max: 1, fade: { points } } } });
      assert.deepEqual(admitted.findings.map(({ kind, segments }) => [kind, ...segments]),
        [["parameter", "particle", "opacity", "fade"]]);
      assert.equal(admitted.recipe.particle.opacity.fade, undefined);
    }
    for (const [output, clamped] of [[-0.1, 0], [1.5, 1]] as const) {
      const admitted = admitEffectTransport({
        ...base,
        particle: { ...base.particle, opacity: { min: 1, max: 1, fade: { points: [{ source: 0, output }] } } },
      });
      assert.deepEqual(admitted.findings.map(({ kind, segments }) => [kind, ...segments]),
        [["parameter", "particle", "opacity", "fade"]]);
      assert.equal(admitted.recipe.particle.opacity.fade?.points[0]?.output, clamped);
    }
  });

  test("mends a final extent below the largest size beside findings", () => {
    const base = sprayRecipe();
    for (const end of [0.025, -1]) {
      const admitted = admitEffectTransport({ ...base, particle: { ...base.particle, size: { min: 0.02, max: 0.03, end } } });
      assert.deepEqual(admitted.findings.map(({ kind, segments }) => [kind, ...segments]),
        [["parameter", "particle", "size", "end"]]);
      assert.equal(admitted.recipe.particle.size.end, 0.03);
    }
  });

  test("overflow in the stain extent and maximum speed leaves the recipe playable", () => {
    const source = ballistic({ stainSizeMultiplier: 2, velocitySpread: { x: Number.MAX_VALUE, y: 1, z: 2 } });
    source.motion.wind.x = -Number.MAX_VALUE;
    source.particle.size.end = Number.MAX_VALUE;
    const admitted = admitEffectTransport(source);
    assert.deepEqual(admitted.findings.map(({ kind, segments }) => [kind, ...segments]), [
      ["parameter", "motion", "ballistic", "stainSizeMultiplier"],
      ["parameter", "motion", "ballistic", "velocitySpread", "x"],
    ]);
    assert.equal(admitted.recipe.motion.ballistic!.stainSizeMultiplier, 1);
    assert.deepEqual(admitted.recipe.motion.ballistic!.velocitySpread, { x: 0, y: 1, z: 2 });
    assert.equal(source.motion.ballistic!.stainSizeMultiplier, 2);
  });

  test("mends ballistic transport and budget fields outside their ranges beside findings", () => {
    for (const [fields, segment, value] of [
      [{ gravity: -1 }, ["gravity"], { gravity: 0 }],
      [{ stainSizeMultiplier: 0 }, ["stainSizeMultiplier"], { stainSizeMultiplier: 1 }],
      [{ stainSizeMultiplier: -1 }, ["stainSizeMultiplier"], { stainSizeMultiplier: 1 }],
      [{ velocitySpread: { x: -0.1, y: 0, z: 2 } }, ["velocitySpread", "x"], { velocitySpread: { x: 0, y: 0, z: 2 } }],
      [{ velocitySpread: { x: 1, y: 2, z: -1 } }, ["velocitySpread", "z"], { velocitySpread: { x: 1, y: 2, z: 0 } }],
    ] as const) {
      const admitted = admitEffectTransport(ballistic(fields));
      assert.deepEqual(admitted.findings.map(({ kind, segments }) => [kind, ...segments]),
        [["parameter", "motion", "ballistic", ...segment]]);
      assert.deepEqual(admitted.recipe.motion.ballistic, ballistic(value).motion.ballistic);
    }
    const bad = sprayRecipe();
    const mendedBudget = admitEffectTransport({
      ...bad,
      emission: { ...bad.emission, burst: -3 },
      budget: { maxParticles: 0 },
    });
    assert.deepEqual(mendedBudget.findings.map(({ kind, segments }) => [kind, ...segments]), [
      ["parameter", "emission", "burst"], ["parameter", "budget", "maxParticles"],
    ]);
    assert.equal(mendedBudget.recipe.emission.burst, 0);
    assert.equal(mendedBudget.recipe.budget.maxParticles, 1);
  });
});
