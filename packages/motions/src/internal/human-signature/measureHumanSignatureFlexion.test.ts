import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { measureHumanSignatureFlexion } from "./measureHumanSignatureFlexion";

test("measureHumanSignatureFlexion is 0 straight, 90 at a right angle and 180 folded back", () => {
  const o = { x: 0, y: 0, z: 0 };
  const up = { x: 0, y: 1, z: 0 };
  assert.equal(measureHumanSignatureFlexion(o, up, { x: 0, y: 3, z: 0 }), 0);
  assert.ok(Math.abs(measureHumanSignatureFlexion(o, up, { x: 2, y: 1, z: 0 }) - 90) < 1e-12);
  assert.equal(measureHumanSignatureFlexion(o, up, { x: 0, y: 0.5, z: 0 }), 180);
});

test("measureHumanSignatureFlexion ignores segment lengths", () => {
  const a = measureHumanSignatureFlexion({ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 1, y: 2, z: 0 });
  const b = measureHumanSignatureFlexion({ x: 0, y: -3, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 5, y: 6, z: 0 });
  assert.ok(Math.abs(a - 45) < 1e-12);
  assert.ok(Math.abs(b - 45) < 1e-12);
});
