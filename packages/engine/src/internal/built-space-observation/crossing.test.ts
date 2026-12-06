import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { crossing } from "./crossing";

const ORIGIN = { x: 0, y: 0, z: 0 };
const EAST = { x: 1, y: 0, z: 0 };
const segment = (x: number, z0: number, z1: number) => ({ from: { x, y: 0, z: z0 }, to: { x, y: 0, z: z1 } });

void test("returns the ray distance to a segment it crosses, either winding", (): void => {
  assert.equal(crossing(ORIGIN, EAST, segment(2, -1, 1)), 2);
  assert.equal(crossing(ORIGIN, EAST, segment(2, 1, -1)), 2);
  assert.equal(crossing(ORIGIN, { x: 2, y: 0, z: 0 }, segment(2, -1, 1)), 1);
});

void test("counts a crossing behind the eye with a negative distance", (): void => {
  assert.equal(crossing(ORIGIN, EAST, segment(-2, -1, 1)), -2);
});

void test("misses a segment beside the ray and a parallel one", (): void => {
  assert.equal(crossing(ORIGIN, EAST, segment(2, 1, 3)), null);
  assert.equal(crossing(ORIGIN, EAST, { from: { x: 1, y: 0, z: 1 }, to: { x: 3, y: 0, z: 1 } }), null);
});
