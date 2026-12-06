import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { departureOf } from "./departureOf";

const shoulder = { x: 0, y: 0, z: 0 };
const wrist = { x: 0, y: -0.6, z: 0 };

test("reads the angle about the shoulder-to-wrist line between the shown elbow and the hint", () => {
  const elbow = { x: 0.1, y: -0.3, z: 0 };
  assert.ok(Math.abs(departureOf(shoulder, elbow, wrist, { x: 0.5, y: -0.1, z: 0 })) < 1e-9);
  assert.ok(Math.abs(departureOf(shoulder, elbow, wrist, { x: 0, y: -0.2, z: 0.4 }) - 90) < 1e-9);
  assert.ok(Math.abs(departureOf(shoulder, elbow, wrist, { x: -0.2, y: -0.5, z: 0 }) - 180) < 1e-9);
});

test("reads zero when either side has no extent off the line", () => {
  assert.equal(departureOf(shoulder, { x: 0, y: -0.3, z: 0 }, wrist, { x: 0.3, y: 0, z: 0 }), 0);
  assert.equal(departureOf(shoulder, { x: 0.1, y: -0.3, z: 0 }, wrist, { x: 0, y: 1, z: 0 }), 0);
});
