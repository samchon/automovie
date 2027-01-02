import assert from "node:assert/strict";
import { test } from "vitest";

import { watchHost } from "../test/watchHost";
import type { ILevelRegion } from "./ILevelRegion";
import { clampMassPlace } from "./clampMassPlace";

test.each([1, 2])("wished clamps leave %i preferred footprints unread until a kept clamp", (count) => {
  const square = (radius: number): ILevelRegion => ({
    sides: [
      { x: 1, z: 0, most: radius }, { x: 0, z: 1, most: radius },
      { x: -1, z: 0, most: radius }, { x: 0, z: -1, most: radius },
    ],
    corners: [-radius, radius].flatMap((x) => [-radius, radius].map((z) => ({ x, z }))),
  });
  const whole = square(1);
  const preferred = square(0.5);
  const at = { x: 0.75, z: 0 };
  const reads: number[] = [];
  const regions = Array.from({ length: count }, (_, index) => ({
    whole,
    get habit() {
      reads.push(index);
      return index === count - 1 ? preferred : null;
    },
  }));
  const near = 1 / 1024;
  assert.deepEqual(clampMassPlace(at, regions, "wished", near), at);
  assert.equal(reads.length, 0);
  assert.deepEqual(clampMassPlace(at, regions, "kept", near), { x: 0.5, z: 0 });
  assert.deepEqual([...new Set(reads)], regions.map((_, index) => index));
  reads.length = 0;
  assert.deepEqual(clampMassPlace({ x: 2, z: 0 }, regions, "wished", near), { x: 1, z: 0 });
  assert.equal(reads.length, 0);
});

test.each([2, 4])("a place inside %i common supports needs just the first crossing", (count) => {
  const whole: ILevelRegion = {
    sides: [
      { x: 1, z: 0, most: 1 }, { x: 0, z: 1, most: 1 },
      { x: -1, z: 0, most: 1 }, { x: 0, z: -1, most: 1 },
    ],
    corners: [{ x: 1, z: 1 }, { x: -1, z: 1 }, { x: -1, z: -1 }, { x: 1, z: -1 }],
  };
  const near = 1 / 1024;
  const at = { x: 1 + near, z: -0 };
  const regions = Array.from({ length: count }, () => ({ whole, habit: null }));
  const full = watchHost(Math, "abs", () => clampMassPlace(at, regions, "kept", near));
  assert.equal(full.value, at);
  assert.ok(full.calls.length >= 4 * count * (4 * count - 1) / 2);
  for (const rule of ["kept", "wished"] as const) {
    const direct = watchHost(Math, "abs", () => clampMassPlace(at, regions, rule, near, true));
    assert.equal(direct.value, at);
    assert.equal(direct.calls.length, 1);
  }
  const outside = { x: 2, z: 2 };
  assert.deepEqual(clampMassPlace(outside, regions, "wished", near, true), { x: 1, z: 1 });
  assert.deepEqual(clampMassPlace(at, regions, "inner", near, true),
    clampMassPlace(at, regions, "inner", near));
  assert.equal(clampMassPlace(at, [{ whole, habit: whole }, ...regions], "inner", near, true), at);
  // Without a common corner, the second footprint still shrinks on its own.
  const strip = { ...whole, sides: whole.sides.filter(({ z }) => z === 0) };
  const parallel = [{ whole: strip, habit: strip }, { whole: strip, habit: null }];
  const middle = { x: 0.75, z: 0 };
  assert.deepEqual(clampMassPlace(middle, parallel, "inner", near, true), { x: 0.625, z: 0 });
});

test.each([8, 16])("only a miss needs corners across %i pressure samples", (count) => {
  let reads = 0;
  const near = 1 / 1024;
  const whole: ILevelRegion = {
    sides: [
      { x: 1, z: 0, most: 1 }, { x: -1, z: 0, most: 1 },
      { x: 0, z: 1, most: 1 }, { x: 0, z: -1, most: 1 },
    ],
    get corners() {
      ++reads;
      return [{ x: 1, z: 1 }, { x: -1, z: 1 }, { x: -1, z: -1 }, { x: 1, z: -1 }];
    },
  };
  const regions = [{ whole, habit: null }];
  for (const rule of ["wished", "kept"] as const) {
    for (let i = 0; i < count; ++i) {
      const at = { x: i / count, z: 1 + near };
      assert.deepEqual(clampMassPlace(at, regions, rule, near), at);
    }
  }
  assert.equal(reads, 0);
  const outside = clampMassPlace({ x: 2, z: 2 }, regions, "wished", near);
  assert.ok(Math.abs(outside.x - 1) <= near && Math.abs(outside.z - 1) <= near);
  assert.equal(reads, 1);
  const inner = clampMassPlace({ x: 0.75, z: 0 }, regions, "inner", near);
  assert.deepEqual(inner, { x: 0.5, z: 0 });
});
