import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePlantingContainsPoint } from "./preparePlantingContainsPoint";

test("contains every point without an envelope", () => {
  assert.equal(
    preparePlantingContainsPoint({ kind: "none" })({ x: 1e9, y: -1e9, z: 0 }),
    true,
  );
});

test("contains a closed box's faces and refuses beyond them", () => {
  const contains = preparePlantingContainsPoint({
    kind: "box",
    min: { x: -1, y: 0, z: -1 },
    max: { x: 1, y: 2, z: 1 },
  });
  assert.equal(contains({ x: 1, y: 2, z: -1 }), true);
  assert.equal(contains({ x: 0, y: 1, z: 0 }), true);
  assert.equal(contains({ x: 1.0001, y: 1, z: 0 }), false);
  assert.equal(contains({ x: 0, y: -0.0001, z: 0 }), false);
});

test("contains a closed sphere's surface and refuses beyond it", () => {
  const contains = preparePlantingContainsPoint({
    kind: "sphere",
    center: { x: 0, y: 1, z: 0 },
    radius: 2,
  });
  assert.equal(contains({ x: 0, y: 3, z: 0 }), true);
  assert.equal(contains({ x: 2, y: 1, z: 0.1 }), false);
});
