import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { aim } from "./aim";

void test("aims a station at its target with a unit direction", (): void => {
  const position = { x: 0, y: 1, z: 0 };
  const target = { x: 0, y: 1, z: 2 };
  assert.deepEqual(aim(position, target), { position, direction: { x: 0, y: 0, z: 1 }, target });
});

void test("refuses a target within the observation slack of the station", (): void => {
  assert.equal(aim({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1e-7 }), null);
});
