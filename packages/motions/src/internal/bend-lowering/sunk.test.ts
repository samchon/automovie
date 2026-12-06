import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sunk } from "./sunk";

const ankle = { x: 0, y: 0, z: 0 };
const standing = { x: 0, y: 0.9, z: 0 };

test("lets the root not sink before the stoop starts", () => {
  assert.equal(sunk(standing, standing, ankle, 0.64, 0), 0);
});

test("sinks the hip onto the sphere of the interpolated squared reach about the ankle", () => {
  // At full depth the reach is 0.8 m: a hip 0.3 m out stands sqrt(0.64 - 0.09) up.
  const lowered = { x: 0.3, y: 0.9, z: 0 };
  assert.ok(Math.abs(sunk(standing, lowered, ankle, 0.64, 1) - (0.9 - Math.sqrt(0.55))) < 1e-15);
  // Halfway the squared reach is 0.81 + (0.64 - 0.81) / 2.
  assert.ok(Math.abs(sunk(standing, lowered, ankle, 0.64, 0.5) - (0.9 - Math.sqrt(0.725 - 0.09))) < 1e-15);
});

test("reads a hip beyond the reach as unreachable", () => {
  assert.equal(sunk(standing, { x: 0.85, y: 0.9, z: 0 }, ankle, 0.64, 1), -Infinity);
});
