import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareLoftReturns } from "./prepareLoftReturns";

/** A closed grid with a double row of creases between two opposing sheets. */
const SIDE = 7;
const faces = Array.from({ length: SIDE * SIDE }, (_, id) => {
  const x = id % SIDE;
  const y = Math.floor(id / SIDE);
  const next = (x + 1) % SIDE;
  const above = (y + 1) % SIDE;
  return [id, y * SIDE + next, above * SIDE + next, above * SIDE + x];
});

test("a released crease returns to its own sheet after translation and reflection", () => {
  for (const offset of [0, 128]) for (const sign of [1, -1]) {
    const held = new Set<number>();
    const normals: number[] = [];
    const creased = faces.map((_, id) => {
      const row = Math.floor(id / SIDE);
      if (row === 2 || row === 3) held.add(id);
      normals.push(sign, 0, 0);
      return held.has(id);
    });
    const reads = new Uint32Array(faces.length);
    const marks = faces.map((_, id) => [
      [0, id, 0, -sign, 0, 0],
      [sign, id, 0, sign, 0, 0],
      [sign, id, 1, sign, 0, 0],
    ]);
    const { seeds, choose, thin } = prepareLoftReturns(new Proxy(marks, {
      get(source, key) {
        if (typeof key === "string" && Number.isInteger(Number(key))) ++reads[Number(key)]!;
        return Reflect.get(source, key);
      },
    }), [0, offset, 0], 2);
    // Initially smooth points face the opposite way. The first one
    // legitimately belongs at the world origin on the untranslated grid.
    for (let id = 0; id < faces.length; ++id)
      if (!creased[id]) choose(id, -sign, 0, 0);
    thin(faces, creased, held, normals, new Set(), () => [[0], [1]]);
    let released = 0;
    for (const [id, sharp] of creased.entries()) {
      assert.equal(reads[id], sharp ? 0 : 1);
      if (sharp) continue;
      if (held.has(id)) ++released;
      // Integer grid coordinates and an exact binary scale. A tie
      // keeps the first edge on that sheet, at z = 0.
      assert.equal(seeds[3 * id], held.has(id) ? 2 * sign : 0);
      assert.equal(seeds[3 * id + 1], offset + 2 * id);
      assert.equal(seeds[3 * id + 2], 0);
    }
    assert.ok(released > 0 && released < held.size);
  }
});
