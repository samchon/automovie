import { assert, test } from "../../../../../test/src/support/unit";
import { blendVector } from "./blendVector";

test("keeps opposing finite coordinates representable across a convex blend", () => {
  const extent = Number.MAX_VALUE;
  const from = { x: -extent, y: extent, z: 2 };
  const to = { x: extent, y: -extent, z: 6 };
  assert.deepEqual(blendVector(from, to, 0.5), { x: 0, y: 0, z: 4 });
  assert.deepEqual(blendVector(from, to, 0), from);
  assert.deepEqual(blendVector(from, to, 1), to);
  assert.deepEqual(
    blendVector({ x: 1, y: 4, z: 9 }, { x: 3, y: 3, z: 6 }, 2),
    { x: 5, y: 2, z: 3 },
  );
});
