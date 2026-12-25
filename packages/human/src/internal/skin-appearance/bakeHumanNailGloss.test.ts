import { HUMAN_GLOSS_ROUGHNESS } from "./HUMAN_GLOSS_ROUGHNESS";
import assert from "node:assert/strict";

import { test } from "vitest";

import { bakeHumanNailGloss } from "./bakeHumanNailGloss";

const LAYOUT: Parameters<typeof bakeHumanNailGloss>[0] = {
  size: 8, sources: Int32Array.of(0, 1, 2), indices: Uint32Array.of(0, 1, 2), uvs: Float32Array.of(0, 0, 2, 0, 0, 2),
};

const ROUGH: Float32Array = new Float32Array(3).fill(0.6);

function bake(nail: number, hollow: number | null): readonly [number, number] {
  const gloss: ReturnType<typeof bakeHumanNailGloss> = bakeHumanNailGloss(
    LAYOUT, new Int32Array(64), new Float32Array(3).fill(nail), ROUGH, new Float32Array(3).fill(0.5), 0.4,
    hollow === null ? null : (): number => hollow,
  );
  for (let i: number = 1; i < 64; ++i) {
    assert.equal(gloss.roughness[3 * i + 1], gloss.roughness[1]);
    assert.equal(gloss.strength[2 * i + 1], gloss.strength[1]);
  }
  return [gloss.roughness[1]!, gloss.strength[1]!];
}

test("a hollow of the skin loses oil and gains roughness by its depth, and a nail has none", (): void => {
  assert.deepEqual(bake(0, null), [153, 128]);
  assert.deepEqual(bake(0, 0), [153, 128]);
  // 0.119 of roughness, and 0.24 over the source's 0.1708 of the body's 0.4 of oil.
  assert.deepEqual(bake(0, 0.5), [Math.round(255 * 0.6595), Math.round(255 * (0.5 - 0.5 * 0.4 * 0.24 / 0.1708))]);
  // Skin that stands out is smoother and oilier, and no value leaves its range.
  assert.deepEqual(bake(0, -0.1), [Math.round(255 * 0.5881), Math.round(255 * (0.5 + 0.1 * 0.4 * 0.24 / 0.1708))]);
  assert.deepEqual(bake(0, 9), [255, 0]);
  assert.deepEqual(bake(1, 0.5), [Math.round(255 * HUMAN_GLOSS_ROUGHNESS.nail), 255]);
});

test("skin whose vertices are unevenly rough is so between them", (): void => {
  const gloss: ReturnType<typeof bakeHumanNailGloss> = bakeHumanNailGloss(
    LAYOUT, new Int32Array(64), new Float32Array(3), Float32Array.of(0.4, 0.8, 0.4), new Float32Array(3).fill(0.5), 0.4, null,
  );
  // The second corner weighs one thirty-second at the first texel of a row and fifteen at the last.
  for (let i: number = 0; i < 64; ++i)
    assert.ok(Math.abs(gloss.roughness[3 * i + 1]! - 255 * (0.4 + 0.4 * (i % 8 + 0.5) / 16)) < 0.51);
});

test("the moist lips are smoother and reflect more than the skin round them", (): void => {
  const gloss: ReturnType<typeof bakeHumanNailGloss> = bakeHumanNailGloss(
    LAYOUT, new Int32Array(64), new Float32Array(3), ROUGH, new Float32Array(3).fill(0.5), 0.4, null, null,
    (_: number, weights): number => weights[1] < 0.25 ? 1 : 0,
  );
  for (let i: number = 0; i < 64; ++i) {
    const inside: boolean = i % 8 < 4;
    assert.equal(gloss.roughness[3 * i + 1], inside ? Math.round(255 * HUMAN_GLOSS_ROUGHNESS.lip) : 153);
    assert.equal(gloss.strength[2 * i + 1], inside ? 204 : 128);
  }
});

test("a nail's gloss ends where its reader ends it and not at its vertices", (): void => {
  const gloss: ReturnType<typeof bakeHumanNailGloss> = bakeHumanNailGloss(
    LAYOUT, new Int32Array(64), new Float32Array(3).fill(1), ROUGH, new Float32Array(3).fill(0.5), 0.4, null,
    (triangle, weights): number => triangle === 0 && weights[1] < 0.25 ? 1 : 0,
  );
  for (let i: number = 0; i < 64; ++i) {
    // The triangle spans two images, so its second corner has a quarter at the middle of a row.
    const inside: boolean = i % 8 < 4;
    assert.equal(gloss.roughness[3 * i + 1], inside ? Math.round(255 * HUMAN_GLOSS_ROUGHNESS.nail) : 153);
    assert.equal(gloss.strength[2 * i + 1], inside ? 255 : 128);
  }
});
