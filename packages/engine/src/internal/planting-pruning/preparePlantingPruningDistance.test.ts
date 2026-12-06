import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePlantingPruningDistance } from "./preparePlantingPruningDistance";

const up = { x: 0, y: 1, z: 0 };
const origin = { x: 0, y: 0, z: 0 };

test("never cuts without an envelope", () => {
  assert.equal(preparePlantingPruningDistance({ kind: "none" })(origin, up, 99), null);
});

test("cuts at the first box face the axis leaves through", () => {
  const cut = preparePlantingPruningDistance({
    kind: "box",
    min: { x: -1, y: -1, z: -1 },
    max: { x: 1, y: 1.5, z: 1 },
  });
  assert.equal(cut(origin, up, 2), 1.5);
  // Along (0.6, 0.8, 0) the x face is 1 / 0.6 away, the y face 1.5 / 0.8.
  assert.equal(cut(origin, { x: 0.6, y: 0.8, z: 0 }, 10), 1 / 0.6);
  // A negative component leaves through the low face.
  assert.equal(cut({ x: 0, y: 1, z: 0 }, { x: 0, y: -1, z: 0 }, 5), 2);
});

test("leaves a segment ending before or at its exit uncut", () => {
  const cut = preparePlantingPruningDistance({
    kind: "box",
    min: { x: -1, y: -1, z: -1 },
    max: { x: 1, y: 1.5, z: 1 },
  });
  assert.equal(cut(origin, up, 1), null);
  assert.equal(cut(origin, up, 1.5), null);
});

test("cuts where the axis leaves a sphere", () => {
  // From the center: b = 0, c = -r^2, so the exit is r.
  const cut = preparePlantingPruningDistance({
    kind: "sphere",
    center: origin,
    radius: 1,
  });
  assert.equal(cut(origin, { x: 1, y: 0, z: 0 }, 2), 1);
  // From (0, -0.6, 0) upward: b = -0.6, c = 0.36 - 1, exit = 0.6 + 0.8.
  assert.equal(cut({ x: 0, y: -0.6, z: 0 }, up, 2), 0.6 + Math.sqrt(0.36 + 0.64));
  assert.equal(cut(origin, up, 0.5), null);
});
