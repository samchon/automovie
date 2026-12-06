import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { rests } from "./rests";

test("rests only within the still place and turn bounds", () => {
  const unit = { x: 0, y: 0, z: 0, w: 1 };
  assert.equal(rests({ position: { x: 0, y: 0, z: 0 }, rotation: unit }), true);
  // 1 nm of travel is the still bound; a micrometre moves the prop.
  assert.equal(rests({ position: { x: 1e-9, y: 0, z: 0 }, rotation: unit }), true);
  assert.equal(rests({ position: { x: 1e-6, y: 0, z: 0 }, rotation: unit }), false);
  // A one-degree turn moves the prop.
  const half: number = Math.PI / 360;
  assert.equal(
    rests({ position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) } }),
    false,
  );
});
