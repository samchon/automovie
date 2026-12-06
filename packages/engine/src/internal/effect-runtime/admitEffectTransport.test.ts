import type { IAutoMovieEffectRecipe } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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
  test("admits a recipe in range, with or without ballistic transport", () => {
    admitEffectTransport(recipe());
    admitEffectTransport(ballistic({ stainSizeMultiplier: 16, velocitySpread: { x: 0, y: 50, z: 1 } }));
    const base = recipe();
    admitEffectTransport({ ...base, particle: { ...base.particle, size: { min: 0.02, max: 0.03, end: 20 } } });
  });

  test("refuses an unknown opacity envelope", () => {
    const base = recipe();
    assert.throws(
      () => admitEffectTransport({ ...base, particle: { ...base.particle, opacity: { min: 1, max: 1, envelope: "pulse" } } } as unknown as IAutoMovieEffectRecipe),
      /Invalid effect opacity envelope/,
    );
  });

  test("refuses a final extent below the largest size or above 20", () => {
    const base = recipe();
    for (const end of [0.025, 20.5])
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
      { stainSizeMultiplier: 16.5 },
      { velocitySpread: { x: -0.1, y: 0, z: 0 } },
      { velocitySpread: { x: 0, y: 0, z: 51 } },
    ])
      assert.throws(() => admitEffectTransport(ballistic(fields)), /Invalid effect ballistic transport/, JSON.stringify(fields));
  });
});
