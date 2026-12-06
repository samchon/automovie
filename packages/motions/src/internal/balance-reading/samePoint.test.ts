import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { samePoint } from "./samePoint";

test("compares coordinates as the same values, not merely equal numbers", (): void => {
  assert.equal(samePoint({ x: 1, y: 2, z: 3 }, { x: 1, y: 2, z: 3 }), true);
  assert.equal(samePoint({ x: 1, y: 2, z: 3 }, { x: 1, y: 2, z: 3.000001 }), false);
  assert.equal(samePoint({ x: 0, y: 0, z: 0 }, { x: -0, y: 0, z: 0 }), false);
  assert.equal(samePoint({ x: Number.NaN, y: 0, z: 0 }, { x: Number.NaN, y: 0, z: 0 }), true);
});

test("matches an absent point only with another absent point", (): void => {
  assert.equal(samePoint(undefined, undefined), true);
  assert.equal(samePoint(undefined, { x: 0, y: 0, z: 0 }), false);
  assert.equal(samePoint({ x: 0, y: 0, z: 0 }, undefined), false);
});
