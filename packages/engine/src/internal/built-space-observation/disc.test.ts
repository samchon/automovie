import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { disc } from "./disc";

const CENTRE = { x: 0, y: 0, z: 0 };

void test("returns the plan entry and exit distances through a disc", (): void => {
  assert.deepEqual(disc({ x: 0, y: 5, z: -5 }, { x: 0, y: 0, z: 1 }, CENTRE, 2), { lo: 3, hi: 7 });
});

void test("misses a disc the plan ray passes or only grazes", (): void => {
  assert.equal(disc({ x: 5, y: 0, z: -5 }, { x: 0, y: 0, z: 1 }, CENTRE, 2), null);
  assert.equal(disc({ x: 2, y: 0, z: -5 }, { x: 0, y: 0, z: 1 }, CENTRE, 2), null);
});

void test("reads a vertical ray as wholly inside or wholly outside", (): void => {
  const up = { x: 0, y: 1, z: 0 };
  assert.deepEqual(disc({ x: 1, y: 0, z: 0 }, up, CENTRE, 2), { lo: -Infinity, hi: Infinity });
  assert.equal(disc({ x: 3, y: 0, z: 0 }, up, CENTRE, 2), null);
});
