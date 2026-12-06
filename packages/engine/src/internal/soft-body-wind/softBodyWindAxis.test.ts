import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { softBodyWindAxis } from "./softBodyWindAxis";

test("reads the zero axis without wind", () => {
  assert.deepEqual(softBodyWindAxis({ wind: null }), { x: 0, y: 0, z: 0 });
});

test("normalizes the declared direction", () => {
  const wind = { acceleration: 1, gustAcceleration: 0, gustHz: 0 };
  assert.deepEqual(
    softBodyWindAxis({ wind: { ...wind, direction: { x: 0, y: 3, z: -4 } } }),
    { x: 0, y: 0.6, z: -0.8 },
  );
  assert.deepEqual(
    softBodyWindAxis({ wind: { ...wind, direction: { x: -2, y: 0, z: 0 } } }),
    { x: -1, y: 0, z: 0 },
  );
});
