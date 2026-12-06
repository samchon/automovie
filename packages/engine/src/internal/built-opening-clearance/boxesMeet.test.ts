import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { boxesMeet } from "./boxesMeet";

const sweep = { panel: "p", element: "e", min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 2, z: 1 } };

test("meets on every axis, touching faces included", () => {
  assert.equal(boxesMeet(sweep, { min: { x: 0.5, y: 0.5, z: 0.5 }, max: { x: 3, y: 3, z: 3 } }), true);
  assert.equal(boxesMeet(sweep, { min: { x: 1, y: 2, z: 1 }, max: { x: 3, y: 3, z: 3 } }), true);
});

test("misses when any one axis separates", () => {
  assert.equal(boxesMeet(sweep, { min: { x: 0, y: 2.1, z: 0 }, max: { x: 1, y: 3, z: 1 } }), false);
  assert.equal(boxesMeet(sweep, { min: { x: -2, y: 0, z: 0 }, max: { x: -0.1, y: 2, z: 1 } }), false);
});
