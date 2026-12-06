import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanHandFrameWorldPoint } from "./prepareHumanHandFrameWorldPoint";

test("applies the wrist rotation before adding its world position", () => {
  const read = prepareHumanHandFrameWorldPoint({ x: 1, y: 2, z: 3 });
  assert.deepEqual(
    read({ x: 4, y: 5, z: 6 }, { x: 0, y: 1, z: 0, w: 0 }),
    { x: 3, y: 7, z: 3 },
  );
  assert.deepEqual(
    read({ x: -2, y: -1, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }),
    { x: -1, y: 1, z: 3 },
  );
});
