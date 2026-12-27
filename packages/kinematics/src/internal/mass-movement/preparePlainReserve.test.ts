import assert from "node:assert/strict";
import { test } from "vitest";

import { measureRegionReserve } from "./measureRegionReserve";
import { preparePlainReserve } from "./preparePlainReserve";

test("inside a fixed support the sign needs no further side reads and a miss keeps its distance", (): void => {
  const corners = [-1, 1].flatMap((x) => [-1, 1].map((z) => ({ x, z })));
  const sides = [-1, 1].flatMap((n) => [{ x: n, z: 0, most: 1 }, { x: 0, z: n, most: 1 }]);
  const near: number = 64 * Number.EPSILON;
  let reads: number = 0;
  const read = preparePlainReserve({
    corners,
    sides: sides.map(({ x, z }) => ({ x, z, get most(): number { ++reads; return 1; } })),
  }, near);
  assert.equal(reads, 4);
  for (const count of [31, 62])
    for (let step: number = count; step >= 0; --step) {
      const point = { x: step / count - 0.5, z: 0.25 };
      const distance: number = measureRegionReserve({ corners, sides }, point, near).reserve;
      const bound: number = read(point);
      assert.ok(bound >= 0 && bound <= distance);
    }
  assert.equal(reads, 4);
  for (const x of [1, 1 + near / 2, -2, 3, -2, 1])
    for (const z of [0, 2])
      assert.equal(read({ x, z }), measureRegionReserve({ corners, sides }, { x, z }, near).reserve);
  assert.ok(reads > 4);
});
