import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { overlapsFurnishingRect } from "./overlapsFurnishingRect";

const A = { minX: 0, maxX: 2, minZ: 0, maxZ: 2 };

test("finds shared area and lets boxes touch along an edge or a corner", (): void => {
  assert.equal(overlapsFurnishingRect(A, { minX: 1, maxX: 3, minZ: 1, maxZ: 3 }), true);
  assert.equal(overlapsFurnishingRect(A, { minX: 2, maxX: 3, minZ: 0, maxZ: 2 }), false);
  assert.equal(overlapsFurnishingRect(A, { minX: 2, maxX: 3, minZ: 2, maxZ: 3 }), false);
  assert.equal(overlapsFurnishingRect(A, { minX: 5, maxX: 6, minZ: 0, maxZ: 2 }), false);
});

test("treats a nanometre of overlap as touching, and anything past it as overlap", (): void => {
  assert.equal(overlapsFurnishingRect(A, { minX: 2 - 1e-10, maxX: 3, minZ: 0, maxZ: 2 }), false);
  assert.equal(overlapsFurnishingRect(A, { minX: 2 - 1e-8, maxX: 3, minZ: 0, maxZ: 2 }), true);
});
