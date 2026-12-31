import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanSkinContours } from "../../garment-wearer/prepareHumanSkinContours";
import { findHumanBustLevel } from "./findHumanBustLevel";

/** A vertical chest with its side at (20,0) and its front at (8,16) in the horizontal plane. */
function section(flip: boolean, separate: boolean) {
  const positions: number[] = [];
  const indices: number[] = [];
  const prism = (x: number, z: number, low: number, high: number): void => {
    const base = positions.length / 3;
    const ring = [[20, 0], [10, 16], [-10, 16], [-20, 0], [0, -16]] as const;
    for (const height of [low, high])
      for (const [left, ahead] of ring) positions.push(x + left, height, z + ahead);
    const n = ring.length;
    for (let i = 0; i < n; ++i) {
      const a = base + i;
      const b = base + (i + 1) % n;
      if (flip) indices.push(a, b, a + n, b, b + n, a + n);
      else indices.push(a, b, b + n, a, b + n, a + n);
      if (i > 0 && i + 1 < n) indices.push(base, b, a, base + n, a + n, b + n);
    }
  };
  // A second object on the extension of the tape's plane. It touches neither endpoint.
  if (separate) {
    prism(-40, 80, 92, 98);
    // Another part lies directly before the front at the same x and y.
    prism(8, 80, 0, 95);
  }
  prism(0, 0, 0, 120);
  return {
    cut: prepareHumanSkinContours({ positions: Float64Array.from(positions), indices: Uint32Array.from(indices) }),
    neck: { x: 0, y: 100, z: 0 }, low: 20, high: 90,
  };
}

test.each([false, true])("a separate section cannot extend the neck tape, reversed diagonal %s", (flip): void => {
  for (const separate of [false, true]) {
    const skin = section(flip, separate);
    // A 20 mm horizontal chord and 48 mm of drop give a 52 mm tape.
    const stated = { bustPointWidth: 16, sideNeckToBustPoint: 52 };
    const level = findHumanBustLevel({ ...skin, stated });
    assert.ok(Math.abs(Math.sqrt(400 + (100 - level) * (100 - level)) - 52) <= 0.1);
    assert.throws(() => findHumanBustLevel({ ...skin, stated: { ...stated, sideNeckToBustPoint: 10 } }),
      /10 mm.*between 20 and 90.*Side .*face/u);
  }
});


test.each([false, true])("the bust tape starts on the wider neck below a longer jaw, reversed %s", (reverse) => {
  const skin = section(reverse, false);
  const jaw = {
    points: [[0, -21], [15, 0], [0, 42], [-15, 0]].map(([x, z]) => ({ x: x!, y: 100, z: z! })),
    chords: [[0, 1], [1, 2], [2, 3], [3, 0]] as const,
    faces: [0, 1, 2, 3],
  };
  const cut: Parameters<typeof findHumanBustLevel>[0]["cut"] = (point, normal) => {
    const rings = skin.cut(point, normal);
    if (point.y !== skin.neck.y || normal.y !== 1) return rings;
    return reverse ? [...rings, jaw] : [jaw, ...rings];
  };
  const level = findHumanBustLevel({
    ...skin, cut, stated: { bustPointWidth: 16, sideNeckToBustPoint: 52 },
    record: (_height, _face, _length, side) => assert.deepEqual(side, { x: 20, y: 100, z: 0 }),
  });
  assert.ok(Math.abs(Math.sqrt(400 + (100 - level) * (100 - level)) - 52) <= 0.1);
});

test.each([false, true])("the bracket and accepted end use two pairs of cuts, reversed diagonal %s", (flip): void => {
  const skin = section(flip, false);
  let cuts: number = 0;
  const cut: Parameters<typeof findHumanBustLevel>[0]["cut"] = (point, normal) => {
    ++cuts;
    return skin.cut(point, normal);
  };
  const stated = { bustPointWidth: 16, sideNeckToBustPoint: 10 };
  assert.throws(() => findHumanBustLevel({ ...skin, cut, stated }), /bracket/u);
  assert.equal(cuts, 5);
  cuts = 0;
  const marks: number[] = [];
  assert.equal(findHumanBustLevel({
    ...skin, cut, high: 52, stated: { ...stated, sideNeckToBustPoint: 52 },
    record: (y, _, length, side, point) => {
      marks.push(y, length);
      assert.deepEqual(side, { x: 20, y: 100, z: 0 });
      assert.deepEqual(point, { x: 8, y: 52, z: 16 });
    },
  }), 52);
  assert.equal(cuts, 5);
  assert.equal(marks.length, 2);
  cuts = 0;
  assert.equal(findHumanBustLevel({
    ...skin, cut, high: 52, support: { x: 20, y: 100, z: 0 },
    stated: { ...stated, sideNeckToBustPoint: 52 },
  }), 52);
  assert.equal(cuts, 4);
  assert.equal(marks[0], 52);
  assert.ok(Math.abs(marks[1]! - 52) <= 0.1);
  cuts = 0;
  assert.throws(() => findHumanBustLevel({ ...skin, cut, stated, belongs: () => false }), /No chest skin/u);
  assert.equal(cuts, 2);
});
