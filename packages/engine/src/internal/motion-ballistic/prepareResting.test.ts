import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareResting } from "./prepareResting";

describe("prepareResting", (): void => {
  test("slides at constant velocity from its start point", (): void => {
    const read = prepareResting({ x: 1, y: 0.1, z: -2 }, { x: 0.5, y: 0, z: 2 });
    assert.deepEqual(read(0), { position: { x: 1, y: 0.1, z: -2 }, velocity: { x: 0.5, y: 0, z: 2 } });
    assert.deepEqual(read(2), { position: { x: 2, y: 0.1, z: 2 }, velocity: { x: 0.5, y: 0, z: 2 } });
  });

  test("hands out a fresh velocity at each read", (): void => {
    const read = prepareResting({ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 });
    assert.notEqual(read(1).velocity, read(1).velocity);
  });
});
